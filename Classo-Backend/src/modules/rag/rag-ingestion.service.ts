import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { decodeNotificationContent } from '../notifications/notifications.service';
import { RagChunkerService } from './rag-chunker.service';
import { RagEmbeddingService } from './rag-embedding.service';
import { DEFAULT_SCHOOL_POLICY_DOCS } from './rag-policy-seed.data';

export const RAG_INGESTION_QUEUE = 'rag-ingestion';

export interface RagIngestionJobData {
  documentId: string;
  schoolId: string;
}

@Injectable()
export class RagIngestionService {
  private readonly logger = new Logger(RagIngestionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chunker: RagChunkerService,
    private readonly embeddingService: RagEmbeddingService,
    @InjectQueue(RAG_INGESTION_QUEUE)
    private readonly ingestionQueue: Queue<RagIngestionJobData>,
  ) {}

  /** Tạo tài liệu mới và đẩy job chunk + embed vào BullMQ (hoặc chạy đồng bộ nếu sync=true) */
  async createAndIngestDocument(params: {
    schoolId: string;
    uploadedBy?: string;
    title: string;
    content: string;
    sourceType?: string;
    sourceId?: string;
    audience?: string;
    gradeLevel?: number | null;
    classId?: string | null;
    studentId?: string | null;
    targetUserId?: string | null;
    fileName?: string | null;
    sync?: boolean;
  }) {
    const doc = await this.prisma.ragDocument.create({
      data: {
        schoolId: params.schoolId,
        uploadedBy: params.uploadedBy ?? null,
        title: params.title.trim(),
        rawContent: params.content.trim(),
        sourceType: params.sourceType ?? 'POLICY_DOC',
        sourceId: params.sourceId ?? null,
        audience: params.audience ?? 'ALL_SCHOOL',
        gradeLevel: params.gradeLevel ?? null,
        classId: params.classId ?? null,
        studentId: params.studentId ?? null,
        targetUserId: params.targetUserId ?? null,
        fileName: params.fileName ?? null,
        status: 'PENDING',
      },
    });

    if (params.sync) {
      return this.processDocument(doc.id, params.schoolId);
    }

    try {
      await this.ingestionQueue.add(
        'ingest-document',
        { documentId: doc.id, schoolId: params.schoolId },
        { removeOnComplete: 50, removeOnFail: 20 },
      );
      return doc;
    } catch (err) {
      this.logger.warn(
        `BullMQ unavailable (${(err as Error).message}), processing document ${doc.id} synchronously.`,
      );
      return this.processDocument(doc.id, params.schoolId);
    }
  }

  /** Xử lý chunking + embedding + lưu pgvector cho 1 RagDocument */
  async processDocument(documentId: string, schoolId: string) {
    const doc = await this.prisma.ragDocument.findFirst({
      where: { id: documentId, schoolId },
    });
    if (!doc) return null;

    await this.prisma.ragDocument.update({
      where: { id: doc.id },
      data: { status: 'PROCESSING', errorMessage: null },
    });

    try {
      const chunks = this.chunker.chunkText(doc.rawContent, doc.title);

      // Xóa chunks cũ nếu re-process
      await this.prisma.documentChunk.deleteMany({
        where: { documentId: doc.id, schoolId },
      });

      for (const ch of chunks) {
        const vector = await this.embeddingService.embedText(
          `${doc.title} — ${ch.sectionTitle}\n${ch.content}`,
          'RETRIEVAL_DOCUMENT',
        );
        const vecLiteral = this.embeddingService.toPgVectorLiteral(vector);
        const chunkId = randomUUID();

        await this.prisma.$executeRawUnsafe(
          `INSERT INTO "document_chunks"
            ("id", "school_id", "document_id", "chunk_index", "section_title", "source_type", "audience", "grade_level", "class_id", "student_id", "target_user_id", "content", "token_count", "embedding")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::vector)`,
          chunkId,
          doc.schoolId,
          doc.id,
          ch.chunkIndex,
          ch.sectionTitle,
          doc.sourceType,
          doc.audience,
          doc.gradeLevel,
          doc.classId,
          doc.studentId,
          doc.targetUserId,
          ch.content,
          ch.tokenCount,
          vecLiteral,
        );
      }

      return this.prisma.ragDocument.update({
        where: { id: doc.id },
        data: {
          status: 'READY',
          chunkCount: chunks.length,
          errorMessage: null,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to ingest document ${doc.id}: ${(err as Error).message}`);
      return this.prisma.ragDocument.update({
        where: { id: doc.id },
        data: {
          status: 'FAILED',
          errorMessage: (err as Error).message.slice(0, 400),
        },
      });
    }
  }

  /** Nạp 18 bộ tài liệu phân tầng theo vai trò/khối/lớp + đồng bộ Thông báo, Bảng tin, Nhận xét, Đơn nghỉ & TKB thật của trường */
  async seedAndReindexSchool(schoolId: string, actorUserId?: string) {
    let policyCount = 0;
    let totalChunks = 0;

    // Map tên lớp -> classId thật trong DB để gắn đúng quyền CLASS cho tài liệu lớp
    const schoolClasses = await this.prisma.class.findMany({
      where: { schoolId },
      select: { id: true, name: true, gradeLevel: true },
    });
    const classIdByName = new Map(schoolClasses.map((c) => [c.name.toUpperCase(), c.id]));

    // Xóa các POLICY_DOC tự động seed trước đây (fileName khớp mẫu hoặc tiêu đề cũ) để cập nhật sạch audience mới
    const seededTitles = new Set(DEFAULT_SCHOOL_POLICY_DOCS.map((d) => d.title));
    const existingPolicyDocs = await this.prisma.ragDocument.findMany({
      where: { schoolId, sourceType: 'POLICY_DOC' },
      select: { id: true, title: true, audience: true, gradeLevel: true, classId: true, fileName: true, chunkCount: true },
    });

    // 1. Seed 18 văn bản phân tầng theo đúng audience (ALL_SCHOOL / ROLE_* / GRADE / CLASS)
    for (const policy of DEFAULT_SCHOOL_POLICY_DOCS) {
      const targetClassId = policy.className
        ? (classIdByName.get(policy.className.toUpperCase()) ?? null)
        : null;
      const targetGradeLevel = policy.gradeLevel ?? null;

      const existing = existingPolicyDocs.find((d) => d.title === policy.title);
      const needsRefresh =
        !existing ||
        existing.audience !== policy.audience ||
        existing.gradeLevel !== targetGradeLevel ||
        existing.classId !== targetClassId;

      if (needsRefresh) {
        if (existing) {
          await this.prisma.ragDocument.delete({ where: { id: existing.id } });
        }
        const processed = await this.createAndIngestDocument({
          schoolId,
          uploadedBy: actorUserId,
          title: policy.title,
          fileName: policy.fileName,
          content: policy.content,
          sourceType: 'POLICY_DOC',
          audience: policy.audience,
          gradeLevel: targetGradeLevel,
          classId: targetClassId,
          sync: true,
        });
        policyCount += 1;
        totalChunks += processed?.chunkCount ?? 0;
      } else {
        totalChunks += existing.chunkCount;
      }
    }

    // Dọn các tài liệu seed cũ không còn nằm trong bộ 18 tài liệu mới (giữ nguyên tài liệu BGH tự upload riêng)
    for (const oldDoc of existingPolicyDocs) {
      if (!seededTitles.has(oldDoc.title) && oldDoc.fileName?.endsWith('.md')) {
        await this.prisma.ragDocument.delete({ where: { id: oldDoc.id } });
      }
    }

    // 2. Đồng bộ các dữ liệu văn bản thực từ DB (xóa bản auto-sync cũ để tránh trùng lặp)
    await this.prisma.ragDocument.deleteMany({
      where: {
        schoolId,
        sourceType: { in: ['NOTIFICATION', 'FEED_POST', 'TIMETABLE', 'GRADE_COMMENT', 'LEAVE_REASON'] },
      },
    });

    let syncedRecords = 0;

    // 2a. Thông báo trường / khối / lớp / cá nhân (loại trừ CHAT_MESSAGE & FEED_POST nội bộ)
    const notifications = await this.prisma.notification.findMany({
      where: {
        schoolId,
        category: { notIn: ['CHAT_MESSAGE', 'FEED_POST'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    for (const n of notifications) {
      const { content, metadata } = decodeNotificationContent(n.content ?? '');
      if (!content.trim()) continue;
      const doc = await this.createAndIngestDocument({
        schoolId,
        uploadedBy: n.senderId,
        title: `[Thông báo] ${n.title}`,
        content: `Ngày đăng: ${n.createdAt.toISOString().slice(0, 10)}\nPhạm vi: ${metadata.targetScope}\nNội dung: ${content}`,
        sourceType: 'NOTIFICATION',
        sourceId: n.id,
        audience: metadata.targetScope || 'ALL_SCHOOL',
        gradeLevel: metadata.targetGrade ?? null,
        classId: metadata.targetClassId ?? null,
        targetUserId: metadata.targetUserId ?? null,
        sync: true,
      });
      syncedRecords += 1;
      totalChunks += doc?.chunkCount ?? 0;
    }

    // 2b. Bài viết Bảng tin (Feed)
    const feedPosts = await this.prisma.notification.findMany({
      where: { schoolId, category: 'FEED_POST' },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    for (const f of feedPosts) {
      const plain = (f.content ?? '').split('\n<!--CLASSO_FEED:')[0].trim();
      if (!plain) continue;
      const doc = await this.createAndIngestDocument({
        schoolId,
        uploadedBy: f.senderId,
        title: `[Bảng tin trường] ${f.title}`,
        content: `Ngày đăng: ${f.createdAt.toISOString().slice(0, 10)}\n${plain}`,
        sourceType: 'FEED_POST',
        sourceId: f.id,
        audience: 'ALL_SCHOOL',
        sync: true,
      });
      syncedRecords += 1;
      totalChunks += doc?.chunkCount ?? 0;
    }

    // 2c. Nhận xét giáo viên trên Sổ điểm (gắn chặt student_id -> chỉ đúng HS/PH/GV phụ trách mới thấy!)
    const commentedGrades = await this.prisma.gradeEntry.findMany({
      where: { schoolId, comment: { not: null } },
      include: {
        student: { select: { id: true, fullName: true } },
        subject: { select: { name: true } },
        semester: { select: { name: true } },
      },
      take: 60,
    });
    for (const g of commentedGrades) {
      if (!g.comment?.trim()) continue;
      const doc = await this.createAndIngestDocument({
        schoolId,
        uploadedBy: g.enteredBy,
        title: `[Nhận xét môn ${g.subject.name}] ${g.student.fullName}`,
        content: `Học kỳ: ${g.semester.name}. Môn: ${g.subject.name}. Nhận xét của giáo viên: ${g.comment.trim()}`,
        sourceType: 'GRADE_COMMENT',
        sourceId: g.id,
        audience: 'STUDENT',
        studentId: g.studentId,
        sync: true,
      });
      syncedRecords += 1;
      totalChunks += doc?.chunkCount ?? 0;
    }

    // 2d. Lý do đơn xin nghỉ học (gắn chặt student_id theo Nghị định 13/2023)
    const leaves = await this.prisma.leaveRequest.findMany({
      where: { schoolId },
      include: { student: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    for (const l of leaves) {
      const doc = await this.createAndIngestDocument({
        schoolId,
        title: `[Đơn xin nghỉ] ${l.student.fullName} (${l.fromDate.toISOString().slice(0, 10)})`,
        content: `Từ ngày ${l.fromDate.toISOString().slice(0, 10)} đến ${l.toDate.toISOString().slice(0, 10)}. Trạng thái: ${l.status}. Lý do: ${l.reason}${l.reviewNote ? `. Phản hồi GVCN: ${l.reviewNote}` : ''}`,
        sourceType: 'LEAVE_REASON',
        sourceId: l.id,
        audience: 'STUDENT',
        studentId: l.studentId,
        sync: true,
      });
      syncedRecords += 1;
      totalChunks += doc?.chunkCount ?? 0;
    }

    return {
      seededPolicyDocs: policyCount,
      syncedLiveRecords: syncedRecords,
      totalChunks,
    };
  }
}
