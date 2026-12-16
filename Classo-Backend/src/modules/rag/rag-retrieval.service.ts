import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RagEmbeddingService } from './rag-embedding.service';

export interface UserRagAccessScope {
  isAdmin: boolean;
  classIds: string[];
  gradeLevels: number[];
  studentIds: string[];
  sensitiveNames: Array<{ name: string; label: string }>;
}

export interface RetrievedChunk {
  id: string;
  documentId: string;
  title: string;
  sectionTitle: string | null;
  sourceType: string;
  audience: string;
  content: string;
  vectorScore: number;
  ftsScore: number;
  hybridScore: number;
}

/**
 * Tầng Truy xuất Hybrid Search (pgvector Cosine + PostgreSQL Full-Text Search)
 * ĐẶC BIỆT: Luôn tiền lọc quyền (Pre-filtering) bằng SQL WHERE TRƯỚC KHI tính khoảng cách vector
 * dựa trên JWT (schoolId, userId, role) + ParentStudentRelation / ClassStudent / TeacherAssignment.
 */
@Injectable()
export class RagRetrievalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddingService: RagEmbeddingService,
  ) {}

  async resolveAccessScope(user: {
    userId: string;
    schoolId: string;
    role: Role | string;
  }): Promise<UserRagAccessScope> {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    if (isAdmin) {
      return {
        isAdmin: true,
        classIds: [],
        gradeLevels: [],
        studentIds: [],
        sensitiveNames: [],
      };
    }

    const classIds = new Set<string>();
    const gradeLevels = new Set<number>();
    const studentIds = new Set<string>();
    const sensitiveNames: Array<{ name: string; label: string }> = [];

    if (user.role === Role.PARENT) {
      const rels = await this.prisma.parentStudentRelation.findMany({
        where: { parentId: user.userId, student: { schoolId: user.schoolId } },
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              classes: { include: { class: { select: { id: true, gradeLevel: true } } } },
            },
          },
        },
      });
      for (const rel of rels) {
        studentIds.add(rel.student.id);
        sensitiveNames.push({ name: rel.student.fullName, label: 'HS' });
        for (const cs of rel.student.classes) {
          classIds.add(cs.class.id);
          gradeLevels.add(cs.class.gradeLevel);
        }
      }
    } else if (user.role === Role.STUDENT) {
      const stu = await this.prisma.student.findFirst({
        where: { userId: user.userId, schoolId: user.schoolId },
        select: {
          id: true,
          fullName: true,
          classes: { include: { class: { select: { id: true, gradeLevel: true } } } },
        },
      });
      if (stu) {
        studentIds.add(stu.id);
        sensitiveNames.push({ name: stu.fullName, label: 'HS' });
        for (const cs of stu.classes) {
          classIds.add(cs.class.id);
          gradeLevels.add(cs.class.gradeLevel);
        }
      }
    } else if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { userId: user.userId, schoolId: user.schoolId },
        include: {
          homeroomClasses: {
            select: {
              id: true,
              gradeLevel: true,
              students: { select: { studentId: true, student: { select: { fullName: true } } } },
            },
          },
          assignments: {
            include: {
              class: {
                select: {
                  id: true,
                  gradeLevel: true,
                  students: { select: { studentId: true } },
                },
              },
            },
          },
        },
      });
      if (teacher) {
        for (const c of teacher.homeroomClasses) {
          classIds.add(c.id);
          gradeLevels.add(c.gradeLevel);
          for (const cs of c.students) {
            studentIds.add(cs.studentId);
            sensitiveNames.push({ name: cs.student.fullName, label: 'HS' });
          }
        }
        for (const a of teacher.assignments) {
          classIds.add(a.class.id);
          gradeLevels.add(a.class.gradeLevel);
          for (const cs of a.class.students) {
            studentIds.add(cs.studentId);
          }
        }
      }
    }

    return {
      isAdmin: false,
      classIds: Array.from(classIds),
      gradeLevels: Array.from(gradeLevels),
      studentIds: Array.from(studentIds),
      sensitiveNames,
    };
  }

  /**
   * Tìm kiếm Hybrid (Vector Cosine + Full-Text Search) có Pre-Filter phân quyền nghiêm ngặt trong SQL.
   */
  async searchHybrid(
    user: { userId: string; schoolId: string; role: Role | string },
    query: string,
    options: { topK?: number; sourceType?: string } = {},
  ): Promise<{ chunks: RetrievedChunk[]; scope: UserRagAccessScope }> {
    const topK = Math.min(12, Math.max(1, options.topK ?? 6));
    const scope = await this.resolveAccessScope(user);

    const queryVec = await this.embeddingService.embedText(query, 'RETRIEVAL_QUERY');
    const vecLiteral = this.embeddingService.toPgVectorLiteral(queryVec);

    // Xây dựng điều kiện Pre-Filter tham số hóa (param index bắt đầu từ $1)
    // $1 = schoolId, $2 = vecLiteral, $3 = rawQuery, $4 = userId, $5 = roleAudience
    const roleAudienceMap: Record<string, string> = {
      SUPER_ADMIN: 'ROLE_ADMIN',
      SCHOOL_ADMIN: 'ROLE_ADMIN',
      TEACHER: 'ROLE_TEACHER',
      PARENT: 'ROLE_PARENT',
      STUDENT: 'ROLE_STUDENT',
    };
    const roleAudience = roleAudienceMap[String(user.role)] ?? 'ALL_SCHOOL';

    const params: any[] = [user.schoolId, vecLiteral, query.trim(), user.userId, roleAudience];
    const preFilterParts: string[] = ['c.school_id = $1', "d.status = 'READY'"];

    if (options.sourceType) {
      params.push(options.sourceType);
      preFilterParts.push(`c.source_type = $${params.length}`);
    }

    if (!scope.isAdmin) {
      const allowedConditions: string[] = [
        `c.audience = 'ALL_SCHOOL'`,
        `c.audience = $5`,
        `(c.audience = 'USER' AND c.target_user_id = $4)`,
      ];

      if (scope.gradeLevels.length > 0) {
        params.push(scope.gradeLevels);
        allowedConditions.push(`(c.audience = 'GRADE' AND c.grade_level = ANY($${params.length}::int[]))`);
      }
      if (scope.classIds.length > 0) {
        params.push(scope.classIds);
        allowedConditions.push(`(c.audience = 'CLASS' AND c.class_id = ANY($${params.length}::text[]))`);
      }
      if (scope.studentIds.length > 0) {
        params.push(scope.studentIds);
        allowedConditions.push(`(c.audience = 'STUDENT' AND c.student_id = ANY($${params.length}::text[]))`);
      }

      preFilterParts.push(`(${allowedConditions.join(' OR ')})`);
    }

    params.push(topK);
    const limitParam = `$${params.length}`;

    const sql = `
      WITH filtered AS (
        SELECT
          c.id,
          c.document_id AS "documentId",
          d.title,
          c.section_title AS "sectionTitle",
          c.source_type AS "sourceType",
          c.audience,
          c.content,
          CASE
            WHEN c.embedding IS NOT NULL THEN GREATEST(0, 1 - (c.embedding <=> $2::vector))
            ELSE 0
          END AS "vectorScore",
          ts_rank_cd(
            to_tsvector('simple', coalesce(c.section_title, '') || ' ' || c.content),
            plainto_tsquery('simple', $3)
          ) AS "ftsScore"
        FROM "document_chunks" c
        INNER JOIN "rag_documents" d ON d.id = c.document_id
        WHERE ${preFilterParts.join(' AND ')}
      )
      SELECT
        id,
        "documentId",
        title,
        "sectionTitle",
        "sourceType",
        audience,
        content,
        "vectorScore",
        "ftsScore",
        (
          0.66 * "vectorScore" +
          0.30 * LEAST(1.0, "ftsScore" * 4.0) +
          CASE
            WHEN audience = $5 THEN 0.06
            WHEN audience IN ('CLASS', 'STUDENT', 'USER') THEN 0.05
            WHEN audience = 'GRADE' THEN 0.03
            ELSE 0
          END
        ) AS "hybridScore"
      FROM filtered
      ORDER BY "hybridScore" DESC, "vectorScore" DESC
      LIMIT ${limitParam}
    `;

    const rows = await this.prisma.$queryRawUnsafe<
      Array<{
        id: string;
        documentId: string;
        title: string;
        sectionTitle: string | null;
        sourceType: string;
        audience: string;
        content: string;
        vectorScore: number;
        ftsScore: number;
        hybridScore: number;
      }>
    >(sql, ...params);

    const chunks: RetrievedChunk[] = rows.map((r) => ({
      id: r.id,
      documentId: r.documentId,
      title: r.title,
      sectionTitle: r.sectionTitle,
      sourceType: r.sourceType,
      audience: r.audience,
      content: r.content,
      vectorScore: Number(r.vectorScore ?? 0),
      ftsScore: Number(r.ftsScore ?? 0),
      hybridScore: Number(r.hybridScore ?? 0),
    }));

    return { chunks, scope };
  }
}
