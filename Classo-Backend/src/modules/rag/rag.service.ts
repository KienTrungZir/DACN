import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AskRagDto, CreateRagDocumentDto } from './dto/rag.dto';
import { PiiMaskerService } from './pii-masker.service';
import { RagChunkerService } from './rag-chunker.service';
import { RagIngestionService } from './rag-ingestion.service';
import { RagLlmService } from './rag-llm.service';
import { RagRetrievalService } from './rag-retrieval.service';
import { RagToolsService } from './rag-tools.service';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Quản trị hệ thống',
  SCHOOL_ADMIN: 'Ban Giám Hiệu',
  TEACHER: 'Giáo viên',
  PARENT: 'Phụ huynh',
  STUDENT: 'Học sinh',
};

@Injectable()
export class RagService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly retrievalService: RagRetrievalService,
    private readonly ingestionService: RagIngestionService,
    private readonly chunker: RagChunkerService,
    private readonly piiMasker: PiiMaskerService,
    private readonly llmService: RagLlmService,
    private readonly toolsService?: RagToolsService,
  ) {}

  async ask(
    user: { userId: string; schoolId: string; role: Role | string; phone?: string; fullName?: string },
    dto: AskRagDto,
    ipAddress?: string,
  ) {
    const startedAt = Date.now();
    const [school, retrievalRes, toolOutputs] = await Promise.all([
      this.prisma.school.findUnique({
        where: { id: user.schoolId },
        select: { name: true },
      }),
      this.retrievalService.searchHybrid(user, dto.question, {
        topK: dto.topK ?? 6,
      }),
      this.toolsService
        ? this.toolsService.executeRelevantTools(
            {
              userId: user.userId,
              schoolId: user.schoolId,
              role: user.role,
              phone: user.phone ?? '',
              fullName: user.fullName ?? '',
            },
            dto.question,
          )
        : Promise.resolve([]),
    ]);

    const { chunks, scope } = retrievalRes;

    // Lọc các đoạn văn bản có độ liên quan tối thiểu
    const relevant = chunks.filter((c) => c.hybridScore >= 0.12 || c.ftsScore > 0);

    // Che PII (SĐT, CCCD, Email, Tên học sinh) trên cả câu hỏi, kết quả Tool và RAG chunks (Nghị định 13/2023)
    const maskedQuestion = this.piiMasker.mask(dto.question, scope.sensitiveNames);
    const mergedReplacements = new Map<string, string>(maskedQuestion.replacements);
    let totalPiiMasked = maskedQuestion.maskedCount;

    const groundedInputs: Array<{
      index: number;
      title: string;
      sectionTitle?: string | null;
      sourceType: string;
      content: string;
    }> = [];

    // Đưa dữ liệu có cấu trúc từ Tool Calling (đã qua Guard/Service hiện có) lên đầu ngữ cảnh
    for (const tool of toolOutputs) {
      const m = this.piiMasker.mask(tool.summaryText, scope.sensitiveNames);
      totalPiiMasked += m.maskedCount;
      for (const [k, v] of m.replacements.entries()) {
        mergedReplacements.set(k, v);
      }
      groundedInputs.push({
        index: groundedInputs.length + 1,
        title: tool.label,
        sectionTitle: `Dữ liệu thời gian thực (${tool.toolName})`,
        sourceType: 'LIVE_TOOL',
        content: m.maskedText,
      });
    }

    for (const c of relevant) {
      const m = this.piiMasker.mask(c.content, scope.sensitiveNames);
      totalPiiMasked += m.maskedCount;
      for (const [k, v] of m.replacements.entries()) {
        mergedReplacements.set(k, v);
      }
      groundedInputs.push({
        index: groundedInputs.length + 1,
        title: c.title,
        sectionTitle: c.sectionTitle,
        sourceType: c.sourceType,
        content: m.maskedText,
      });
    }

    const llmResult = await this.llmService.generateGroundedAnswer({
      question: maskedQuestion.maskedText,
      schoolName: school?.name ?? 'Nhà trường',
      role: String(user.role),
      roleLabel: ROLE_LABELS[user.role] ?? 'Thành viên',
      userName: user.fullName,
      chunks: groundedInputs,
    });

    const finalAnswer = this.piiMasker.unmask(llmResult.answer, mergedReplacements);
    const latencyMs = Date.now() - startedAt;

    // Ghi nhật ký kiểm toán mọi câu hỏi AI & danh sách tool đã dùng
    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'ASK_RAG',
      entityName: 'RagAssistant',
      newValue: {
        question: maskedQuestion.maskedText.slice(0, 300),
        role: user.role,
        retrievedCount: relevant.length,
        toolsUsed: toolOutputs.map((t) => t.toolName),
        grounded: llmResult.grounded,
        piiMaskedCount: totalPiiMasked,
        provider: llmResult.provider,
        latencyMs,
      },
      ipAddress,
    });

    const citations = [
      ...toolOutputs.map((t, idx) => ({
        index: idx + 1,
        documentId: `tool:${t.toolName}`,
        title: t.label,
        sectionTitle: 'Dữ liệu thực tế từ PostgreSQL',
        sourceType: 'LIVE_TOOL',
        audience: user.role,
        score: 1,
        excerpt: t.summaryText.slice(0, 220).trim(),
      })),
      ...relevant.map((c, idx) => ({
        index: toolOutputs.length + idx + 1,
        documentId: c.documentId,
        title: c.title,
        sectionTitle: c.sectionTitle,
        sourceType: c.sourceType,
        audience: c.audience,
        score: Math.round(c.hybridScore * 1000) / 1000,
        excerpt: c.content.slice(0, 220).trim(),
      })),
    ];

    return {
      answer: finalAnswer,
      grounded: llmResult.grounded,
      provider: llmResult.provider,
      model: llmResult.model,
      toolsUsed: toolOutputs.map((t) => ({ toolName: t.toolName, label: t.label })),
      piiMaskedCount: totalPiiMasked,
      latencyMs,
      citations,
    };
  }

  async getDailyDigest(user: JwtUserPayload) {
    if (!this.toolsService) {
      return {
        unreadNotifications: 0,
        latestNotifications: [],
        pendingHomeworkCount: 0,
        pendingHomeworks: [],
        upcomingExamCount: 0,
        upcomingExams: [],
        attendanceSummary: 'Chưa có dữ liệu',
      };
    }
    return this.toolsService.buildDailyDigest(user);
  }

  async semanticSearch(
    user: { userId: string; schoolId: string; role: Role | string },
    query: string,
    sourceType?: string,
    topK = 8,
  ) {
    const { chunks } = await this.retrievalService.searchHybrid(user, query, {
      topK,
      sourceType: sourceType && sourceType !== 'ALL' ? sourceType : undefined,
    });

    return {
      query,
      total: chunks.length,
      items: chunks.map((c) => ({
        id: c.id,
        documentId: c.documentId,
        title: c.title,
        sectionTitle: c.sectionTitle,
        sourceType: c.sourceType,
        audience: c.audience,
        vectorScore: Math.round(c.vectorScore * 1000) / 1000,
        ftsScore: Math.round(c.ftsScore * 1000) / 1000,
        hybridScore: Math.round(c.hybridScore * 1000) / 1000,
        excerpt: c.content.slice(0, 280).trim(),
      })),
    };
  }

  async listDocuments(schoolId: string) {
    const [docs, chunkCount] = await Promise.all([
      this.prisma.ragDocument.findMany({
        where: { schoolId },
        orderBy: [{ sourceType: 'asc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          title: true,
          sourceType: true,
          audience: true,
          gradeLevel: true,
          classId: true,
          fileName: true,
          status: true,
          chunkCount: true,
          errorMessage: true,
          createdAt: true,
          updatedAt: true,
          uploader: { select: { fullName: true } },
        },
      }),
      this.prisma.documentChunk.count({ where: { schoolId } }),
    ]);

    return {
      totalDocuments: docs.length,
      totalChunks: chunkCount,
      documents: docs.map((d) => ({
        ...d,
        uploaderName: d.uploader?.fullName ?? 'Hệ thống',
      })),
    };
  }

  async createDocument(
    user: { userId: string; schoolId: string; role: Role | string },
    dto: CreateRagDocumentDto,
    ipAddress?: string,
  ) {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    if (!isAdmin) {
      throw new ForbiddenException('Chỉ Ban Giám Hiệu mới được quản lý kho tài liệu quy chế.');
    }

    const audience = dto.audience ?? 'ALL_SCHOOL';
    if (audience === 'GRADE' && !dto.gradeLevel) {
      throw new BadRequestException('Vui lòng chọn Khối lớp (gradeLevel) khi phạm vi là Theo Khối.');
    }
    if (audience === 'CLASS' && !dto.classId) {
      throw new BadRequestException('Vui lòng chọn Lớp học (classId) khi phạm vi là Theo Lớp.');
    }

    const doc = await this.ingestionService.createAndIngestDocument({
      schoolId: user.schoolId,
      uploadedBy: user.userId,
      title: dto.title,
      content: dto.content,
      sourceType: dto.sourceType ?? 'POLICY_DOC',
      audience: dto.audience ?? 'ALL_SCHOOL',
      gradeLevel: dto.gradeLevel ?? null,
      classId: dto.classId ?? null,
      studentId: dto.studentId ?? null,
      fileName: dto.fileName ?? null,
      sync: true,
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'INGEST_DOCUMENT',
      entityName: 'RagDocument',
      entityId: doc?.id,
      newValue: {
        title: dto.title,
        sourceType: dto.sourceType ?? 'POLICY_DOC',
        audience: dto.audience ?? 'ALL_SCHOOL',
        chunkCount: doc?.chunkCount ?? 0,
      },
      ipAddress,
    });

    return doc;
  }

  async uploadFileDocument(
    user: { userId: string; schoolId: string; role: Role | string },
    file: Express.Multer.File,
    title?: string,
    audience = 'ALL_SCHOOL',
    gradeLevel?: number,
    classId?: string,
    ipAddress?: string,
  ) {
    const extracted = this.chunker.extractTextFromBuffer(file.buffer, file.originalname);
    if (!extracted || extracted.length < 20) {
      throw new BadRequestException(
        'Không trích xuất được nội dung văn bản từ tệp tải lên (tệp có thể là ảnh scan hoặc trống). Vui lòng dùng tệp .docx, .txt, .md hoặc dán nội dung trực tiếp.',
      );
    }

    return this.createDocument(
      user,
      {
        title: title?.trim() || file.originalname.replace(/\.[^.]+$/, ''),
        content: extracted,
        sourceType: 'POLICY_DOC',
        audience: audience as any,
        gradeLevel,
        classId,
        fileName: file.originalname,
      },
      ipAddress,
    );
  }

  async deleteDocument(
    user: { userId: string; schoolId: string; role: Role | string },
    documentId: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.ragDocument.findFirst({
      where: { id: documentId, schoolId: user.schoolId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy tài liệu trong kho tri thức của trường.');
    }

    await this.prisma.ragDocument.delete({ where: { id: documentId } });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'DELETE_RAG_DOCUMENT',
      entityName: 'RagDocument',
      entityId: documentId,
      oldValue: { title: existing.title, chunkCount: existing.chunkCount },
      ipAddress,
    });

    return { deleted: true, id: documentId };
  }

  async reindexSchool(
    user: { userId: string; schoolId: string; role: Role | string },
    ipAddress?: string,
  ) {
    const summary = await this.ingestionService.seedAndReindexSchool(
      user.schoolId,
      user.userId,
    );

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'REINDEX_RAG_SCHOOL',
      entityName: 'RagDocument',
      newValue: summary,
      ipAddress,
    });

    return summary;
  }
}
