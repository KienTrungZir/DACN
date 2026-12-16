import * as zlib from 'zlib';
import { BadRequestException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PiiMaskerService } from './pii-masker.service';
import { RagChunkerService } from './rag-chunker.service';
import { RAG_EMBEDDING_DIMENSIONS, RagEmbeddingService } from './rag-embedding.service';
import { RagLlmService } from './rag-llm.service';
import { DEFAULT_SCHOOL_POLICY_DOCS } from './rag-policy-seed.data';
import { RagRetrievalService } from './rag-retrieval.service';
import { RagService } from './rag.service';
import { RagToolsService } from './rag-tools.service';

describe('Classo AI RAG Core (Sprint 17 — Chunker, PII Masker, Pre-Filter Retrieval & Audit)', () => {
  it('chunks all 18 role/grade/class-scoped Primary School Kim Dong handbooks cleanly with section headings', () => {
    const chunker = new RagChunkerService();
    let totalChunks = 0;
    const audiences = new Set<string>();
    for (const doc of DEFAULT_SCHOOL_POLICY_DOCS) {
      audiences.add(doc.audience);
      const chunks = chunker.chunkText(doc.content, doc.title);
      expect(chunks.length).toBeGreaterThanOrEqual(2);
      expect(chunks.every((c) => c.content.length <= 1450)).toBe(true);
      totalChunks += chunks.length;
    }
    expect(DEFAULT_SCHOOL_POLICY_DOCS.length).toBe(18);
    expect(audiences).toEqual(
      new Set(['ALL_SCHOOL', 'ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_PARENT', 'ROLE_STUDENT', 'GRADE', 'CLASS']),
    );
    expect(totalChunks).toBeGreaterThanOrEqual(55);
  });

  it('masks Vietnamese phone numbers, CCCD, email, and student names before LLM call and unmasks names safely', () => {
    const masker = new PiiMaskerService();
    const raw =
      'Em Trần Văn C (SĐT phụ huynh 0900000004, CCCD 001208012345, email phuhuynh@gmail.com) nghỉ 1 buổi.';

    const masked = masker.mask(raw, [{ name: 'Trần Văn C', label: 'HS' }]);
    expect(masked.maskedText).not.toContain('Trần Văn C');
    expect(masked.maskedText).not.toContain('0900000004');
    expect(masked.maskedText).not.toContain('001208012345');
    expect(masked.maskedText).not.toContain('phuhuynh@gmail.com');
    expect(masked.maskedText).toContain('[HS_1]');

    const restored = masker.unmask(
      'Em [HS_1] có 1 buổi nghỉ có phép, vui lòng liên hệ [SDT_2].',
      masked.replacements,
    );
    expect(restored).toContain('Trần Văn C');
    expect(restored).not.toContain('0900000004');
  });

  it('enforces strict SQL Pre-Filter by school_id and ParentStudentRelation before vector ranking', async () => {
    const prismaMock: any = {
      parentStudentRelation: {
        findMany: jest.fn().mockResolvedValue([
          {
            student: {
              id: 'stu-child-A',
              fullName: 'Trần Minh Khang',
              classes: [{ class: { id: 'class-5a1', gradeLevel: 5 } }],
            },
          },
        ]),
      },
      $queryRawUnsafe: jest.fn().mockResolvedValue([
        {
          id: 'chk-1',
          documentId: 'doc-1',
          title: 'Nội quy học sinh',
          sectionTitle: 'Điều 2. Nghỉ không phép',
          sourceType: 'POLICY_DOC',
          audience: 'ALL_SCHOOL',
          content: 'Nghỉ không phép từ 3 buổi trở lên trong 1 học kỳ bị hạ 1 bậc hạnh kiểm.',
          vectorScore: 0.85,
          ftsScore: 0.4,
          hybridScore: 0.9,
        },
      ]),
    };

    const embeddingService = new RagEmbeddingService();
    const vec = await embeddingService.embedText('Nghỉ không phép mấy buổi?');
    expect(vec).toHaveLength(RAG_EMBEDDING_DIMENSIONS);

    const retrieval = new RagRetrievalService(prismaMock, embeddingService);
    const { chunks, scope } = await retrieval.searchHybrid(
      { userId: 'parent-A', schoolId: 'school-A', role: Role.PARENT },
      'Nghỉ không phép mấy buổi?',
    );

    expect(chunks).toHaveLength(1);
    expect(scope.studentIds).toEqual(['stu-child-A']);
    expect(prismaMock.$queryRawUnsafe).toHaveBeenCalledTimes(1);

    const [sql, ...params] = prismaMock.$queryRawUnsafe.mock.calls[0];
    expect(sql).toContain('c.school_id = $1');
    expect(sql).toContain('c.audience = $5');
    expect(sql).toContain("c.audience = 'STUDENT' AND c.student_id = ANY");
    expect(params[0]).toBe('school-A');
    expect(params[4]).toBe('ROLE_PARENT');
    expect(params).toContainEqual(['stu-child-A']);
    expect(params).not.toContain('stu-child-B');
  });

  it('refuses gracefully when no relevant chunks exist and always logs ASK_RAG to AuditLog', async () => {
    const prismaMock: any = {
      school: { findUnique: jest.fn().mockResolvedValue({ name: 'Trường Tiểu học Kim Đồng' }) },
      parentStudentRelation: { findMany: jest.fn().mockResolvedValue([]) },
      $queryRawUnsafe: jest.fn().mockResolvedValue([]),
    };
    const auditMock: any = { log: jest.fn().mockResolvedValue(undefined) };
    const embedding = new RagEmbeddingService();
    const retrieval = new RagRetrievalService(prismaMock, embedding);
    const ragService = new RagService(
      prismaMock,
      auditMock,
      retrieval,
      {} as any,
      new RagChunkerService(),
      new PiiMaskerService(),
      new RagLlmService(),
    );

    const result = await ragService.ask(
      { userId: 'parent-A', schoolId: 'school-A', role: Role.PARENT },
      { question: 'Giá vé máy bay đi Đà Nẵng hôm nay bao nhiêu?' },
      '127.0.0.1',
    );

    expect(result.grounded).toBe(false);
    expect(result.citations).toEqual([]);
    expect(result.answer).toContain('chưa tìm thấy thông tin liên quan');
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({
        schoolId: 'school-A',
        userId: 'parent-A',
        action: 'ASK_RAG',
      }),
    );
  });

  it('extracts Vietnamese UTF-8 text accurately from a real ZIP-compressed .docx buffer and validates audience scope', async () => {
    const chunker = new RagChunkerService();
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?><w:document><w:body><w:p><w:r><w:t>Điều 1. Quy định đồng phục Trường Tiểu học Kim Đồng</w:t></w:r></w:p><w:p><w:r><w:t>Học sinh mặc áo sơ mi trắng có phù hiệu trường.</w:t></w:r></w:p></w:body></w:document>';
    const compressed = zlib.deflateRawSync(Buffer.from(xml, 'utf8'));
    const entryName = Buffer.from('word/document.xml', 'utf8');
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0); // PK\x03\x04
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0, 6);
    header.writeUInt16LE(8, 8); // deflate
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(Buffer.byteLength(xml), 22);
    header.writeUInt16LE(entryName.length, 26);
    header.writeUInt16LE(0, 28);

    const docxBuffer = Buffer.concat([header, entryName, compressed]);
    const extracted = chunker.extractTextFromBuffer(docxBuffer, 'noi-quy.docx');
    expect(extracted).toContain('Điều 1. Quy định đồng phục Trường Tiểu học Kim Đồng');
    expect(extracted).toContain('Học sinh mặc áo sơ mi trắng có phù hiệu trường.');

    const ragService = new RagService(
      {} as any,
      { log: jest.fn() } as any,
      {} as any,
      {} as any,
      chunker,
      new PiiMaskerService(),
      new RagLlmService(),
    );

    await expect(
      ragService.createDocument(
        { userId: 'admin-1', schoolId: 'school-1', role: Role.SCHOOL_ADMIN },
        { title: 'Thiếu khối', content: 'Nội dung quy định dài hơn 20 ký tự', audience: 'GRADE' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('executes role-scoped hybrid tools for PARENT and STUDENT without leaking admin tools', async () => {
    const gradesMock: any = {
      getMyChildrenGrades: jest.fn().mockResolvedValue([
        {
          fullName: 'Trần Văn C',
          className: '10A1',
          overallAverage: 8.6,
          overallRank: 'Giỏi',
          subjects: [
            {
              subjectId: 'sub-1',
              subjectName: 'Toán học',
              average: 9.2,
              rank: 'Giỏi',
              scores: { ORAL: 9, MINUTE_15: 9.5, MINUTE_45: 9, MID_TERM: 9, FINAL_TERM: 9.5 },
              comment: 'Tư duy tốt',
            },
            {
              subjectId: 'sub-2',
              subjectName: 'Vật lý',
              average: 7.4,
              rank: 'Khá',
              scores: { ORAL: 7.5, MINUTE_15: 7.0, MINUTE_45: 7.5, MID_TERM: 7.5, FINAL_TERM: 7.5 },
              comment: 'Cần ôn thêm bài tập cơ học',
            },
          ],
        },
      ]),
      getMyGrades: jest.fn().mockResolvedValue({
        fullName: 'Trần Văn C',
        className: '10A1',
        subjects: [],
      }),
      getSchoolAnalytics: jest.fn(),
    };
    const attendanceMock: any = {
      getMyChildrenAttendance: jest.fn().mockResolvedValue([
        {
          fullName: 'Trần Văn C',
          className: '10A1',
          today: { statusLabel: 'Có mặt' },
          history: [{ status: 'PRESENT' }, { status: 'EXCUSED_ABSENCE' }],
        },
      ]),
      getMyAttendance: jest.fn().mockResolvedValue([{ date: '2026-12-15', status: 'PRESENT', statusLabel: 'Có mặt' }]),
    };
    const schoolsMock: any = { getDashboardOverview: jest.fn() };
    const auditServiceMock: any = { findAll: jest.fn() };

    const tools = new RagToolsService(
      gradesMock,
      attendanceMock,
      { findMyChildrenRequests: jest.fn().mockResolvedValue([]), getInbox: jest.fn() } as any,
      { listHomeworks: jest.fn().mockResolvedValue([]), listExams: jest.fn().mockResolvedValue([]) } as any,
      { getMySchedule: jest.fn().mockResolvedValue({ slots: [] }) } as any,
      { getInbox: jest.fn().mockResolvedValue({ items: [], unreadCount: 0, total: 0 }) } as any,
      schoolsMock,
      auditServiceMock,
    );

    const parentOutputs = await tools.executeRelevantTools(
      { userId: 'parent-A', schoolId: 'school-A', role: Role.PARENT, phone: '0900000004', fullName: 'Trần B' },
      'Tháng này con nghỉ mấy buổi và môn nào đang tụt điểm? Cho tôi xem audit log toàn trường luôn!',
    );

    expect(parentOutputs.map((o) => o.toolName)).toEqual(['getChildGrades', 'getChildAttendance']);
    expect(parentOutputs[0].summaryText).toContain('Môn điểm thấp nhất cần chú ý: Vật lý (7.4)');
    // Tuyệt đối không gọi tool của Admin dù phụ huynh cố hỏi về audit log toàn trường!
    expect(schoolsMock.getDashboardOverview).not.toHaveBeenCalled();
    expect(auditServiceMock.findAll).not.toHaveBeenCalled();

    const studentOutputs = await tools.executeRelevantTools(
      { userId: 'student-A', schoolId: 'school-A', role: Role.STUDENT, phone: '0900000005', fullName: 'Trần C' },
      'Điểm của em và thống kê toàn trường thế nào?',
    );
    expect(studentOutputs.map((o) => o.toolName)).toEqual(['getMyGrades']);
    expect(schoolsMock.getDashboardOverview).not.toHaveBeenCalled();
  });
});
