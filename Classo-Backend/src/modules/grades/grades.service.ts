import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssessmentType, Role } from '@prisma/client';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { BulkUpsertGradesDto } from './dto/bulk-upsert-grades.dto';
import { ToggleGradeLockDto } from './dto/toggle-grade-lock.dto';

export const ASSESSMENT_WEIGHTS: Record<AssessmentType, number> = {
  ORAL: 1,
  MINUTE_15: 1,
  MINUTE_45: 2,
  MID_TERM: 2,
  FINAL_TERM: 3,
};

export function computeSubjectAverage(
  scores: Partial<Record<AssessmentType, number | null>>,
): { average: number | null; rank: string } {
  let weightedSum = 0;
  let totalWeight = 0;

  (Object.keys(ASSESSMENT_WEIGHTS) as AssessmentType[]).forEach((type) => {
    const val = scores[type];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      const w = ASSESSMENT_WEIGHTS[type];
      weightedSum += val * w;
      totalWeight += w;
    }
  });

  if (totalWeight === 0) {
    return { average: null, rank: 'Chưa xếp loại' };
  }

  const avg = Math.round((weightedSum / totalWeight) * 10) / 10;
  let rank = 'Yếu';
  if (avg >= 8.0) rank = 'Giỏi';
  else if (avg >= 6.5) rank = 'Khá';
  else if (avg >= 5.0) rank = 'Trung bình';

  return { average: avg, rank };
}

@Injectable()
export class GradesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /** Kiểm tra quyền GV Bộ môn / BGH trên cặp (classId, subjectId) trong schoolId */
  private async verifyGradebookAccess(
    user: JwtUserPayload,
    classId: string,
    subjectId: string,
    semesterId: string,
  ) {
    const [classItem, subject, semester, school] = await Promise.all([
      this.prisma.class.findFirst({ where: { id: classId, schoolId: user.schoolId } }),
      this.prisma.subject.findFirst({ where: { id: subjectId, schoolId: user.schoolId } }),
      this.prisma.semester.findFirst({
        where: { id: semesterId, academicYear: { schoolId: user.schoolId } },
      }),
      this.prisma.school.findUnique({
        where: { id: user.schoolId },
        select: { settings: true },
      }),
    ]);

    if (!classItem) throw new NotFoundException('Không tìm thấy lớp học trong trường');
    if (!subject) throw new NotFoundException('Không tìm thấy môn học trong trường');
    if (!semester) throw new NotFoundException('Không tìm thấy học kỳ hợp lệ');

    if (user.role === Role.TEACHER) {
      const assignment = await this.prisma.teacherAssignment.findFirst({
        where: {
          classId,
          subjectId,
          teacher: { userId: user.userId, schoolId: user.schoolId },
        },
      });
      if (!assignment) {
        throw new ForbiddenException(
          `Bạn không được phân công giảng dạy môn ${subject.name} tại lớp ${classItem.name}`,
        );
      }
    }

    const settings = (school?.settings as Record<string, any>) ?? {};
    const lockedSemesters: string[] = Array.isArray(settings.lockedSemesters)
      ? settings.lockedSemesters
      : [];

    return {
      classItem,
      subject,
      semester,
      isLocked: lockedSemesters.includes(semesterId),
    };
  }

  /** Lấy bảng điểm cả lớp theo môn & học kỳ */
  async getGradeSheet(
    user: JwtUserPayload,
    classId: string,
    subjectId: string,
    semesterId: string,
  ) {
    const { classItem, subject, semester, isLocked } = await this.verifyGradebookAccess(
      user,
      classId,
      subjectId,
      semesterId,
    );

    const [roster, entries] = await Promise.all([
      this.prisma.classStudent.findMany({
        where: { classId, class: { schoolId: user.schoolId } },
        include: {
          student: { select: { id: true, studentCode: true, fullName: true } },
        },
        orderBy: [{ rollNumber: 'asc' }, { student: { fullName: 'asc' } }],
      }),
      this.prisma.gradeEntry.findMany({
        where: {
          schoolId: user.schoolId,
          subjectId,
          semesterId,
          student: { classes: { some: { classId } } },
        },
      }),
    ]);

    const entryByStudentAndType = new Map<string, typeof entries[number]>();
    for (const e of entries) {
      entryByStudentAndType.set(`${e.studentId}:${e.assessmentType}`, e);
    }

    const rows = roster.map((r) => {
      const scores: Partial<Record<AssessmentType, number | null>> = {};
      let comment = '';

      (Object.keys(ASSESSMENT_WEIGHTS) as AssessmentType[]).forEach((type) => {
        const rec = entryByStudentAndType.get(`${r.studentId}:${type}`);
        scores[type] = rec?.score !== null && rec?.score !== undefined ? Number(rec.score) : null;
        if (rec?.comment) comment = rec.comment;
      });

      const { average, rank } = computeSubjectAverage(scores);

      return {
        studentId: r.studentId,
        rollNumber: r.rollNumber,
        studentCode: r.student.studentCode,
        fullName: r.student.fullName,
        scores,
        average,
        rank,
        comment,
      };
    });

    const gradedAverages = rows.map((r) => r.average).filter((v): v is number => v !== null);
    const classAverage =
      gradedAverages.length > 0
        ? Math.round((gradedAverages.reduce((a, b) => a + b, 0) / gradedAverages.length) * 10) / 10
        : null;

    return {
      class: { id: classItem.id, name: classItem.name },
      subject: { id: subject.id, name: subject.name, code: subject.code },
      semester: { id: semester.id, name: semester.name },
      isLocked,
      summary: {
        totalStudents: rows.length,
        gradedCount: gradedAverages.length,
        classAverage,
      },
      rows,
    };
  }

  /** Lưu điểm hàng loạt (Zero-Lag Bulk Save) + Audit Trail khi sửa điểm */
  async bulkUpsertGrades(
    user: JwtUserPayload,
    dto: BulkUpsertGradesDto,
    ipAddress?: string,
  ) {
    const { classItem, subject, isLocked } = await this.verifyGradebookAccess(
      user,
      dto.classId,
      dto.subjectId,
      dto.semesterId,
    );

    if (isLocked) {
      throw new ForbiddenException(
        'Sổ điểm học kỳ này đã bị Ban Giám Hiệu khóa. Vui lòng gửi yêu cầu mở khóa trước khi chỉnh sửa.',
      );
    }

    const roster = await this.prisma.classStudent.findMany({
      where: { classId: dto.classId, class: { schoolId: user.schoolId } },
      select: { studentId: true },
    });
    const validStudents = new Set(roster.map((r) => r.studentId));

    for (const item of dto.entries) {
      if (!validStudents.has(item.studentId)) {
        throw new BadRequestException(`Học sinh ${item.studentId} không thuộc lớp ${classItem.name}`);
      }
    }

    const existingEntries = await this.prisma.gradeEntry.findMany({
      where: {
        schoolId: user.schoolId,
        subjectId: dto.subjectId,
        semesterId: dto.semesterId,
        studentId: { in: Array.from(new Set(dto.entries.map((e) => e.studentId))) },
      },
    });
    const existingMap = new Map(
      existingEntries.map((e) => [`${e.studentId}:${e.assessmentType}`, e]),
    );

    // Chống sửa điểm gian lận: bắt buộc điền lý do khi thay đổi điểm đã lưu
    for (const item of dto.entries) {
      const prev = existingMap.get(`${item.studentId}:${item.assessmentType}`);
      if (prev) {
        const prevScore =
          prev.score !== null && prev.score !== undefined ? Number(prev.score) : null;
        const nextScore = item.score ?? null;
        if (prevScore !== null && prevScore !== nextScore && !item.reason?.trim()) {
          throw new BadRequestException(
            'Bắt buộc điền lý do khi chỉnh sửa điểm số đã được lưu trước đó',
          );
        }
      }
    }

    const auditPayloads: Array<{
      entityId: string;
      oldScore: number | null;
      newScore: number | null;
      studentId: string;
      assessmentType: AssessmentType;
      reason?: string;
    }> = [];

    await this.prisma.$transaction(async (tx) => {
      for (const item of dto.entries) {
        const key = `${item.studentId}:${item.assessmentType}`;
        const prev = existingMap.get(key);
        const nextScore = item.score ?? null;

        if (prev) {
          const prevScore = prev.score !== null && prev.score !== undefined ? Number(prev.score) : null;
          await tx.gradeEntry.update({
            where: { id: prev.id },
            data: {
              score: nextScore,
              comment: item.comment !== undefined ? item.comment : prev.comment,
              enteredBy: user.userId,
            },
          });

          if (prevScore !== nextScore) {
            auditPayloads.push({
              entityId: prev.id,
              oldScore: prevScore,
              newScore: nextScore,
              studentId: item.studentId,
              assessmentType: item.assessmentType,
              reason: item.reason,
            });
          }
        } else if (nextScore !== null || item.comment) {
          await tx.gradeEntry.create({
            data: {
              schoolId: user.schoolId,
              studentId: item.studentId,
              subjectId: dto.subjectId,
              semesterId: dto.semesterId,
              assessmentType: item.assessmentType,
              score: nextScore,
              comment: item.comment ?? null,
              enteredBy: user.userId,
            },
          });
        }
      }
    });

    for (const audit of auditPayloads) {
      await this.auditService.log({
        schoolId: user.schoolId,
        userId: user.userId,
        action: 'UPDATE_GRADE',
        entityName: 'GradeEntry',
        entityId: audit.entityId,
        oldValue: {
          studentId: audit.studentId,
          subjectId: dto.subjectId,
          assessmentType: audit.assessmentType,
          score: audit.oldScore,
        },
        newValue: {
          score: audit.newScore,
          reason: audit.reason ?? null,
        },
        ipAddress,
      });
    }

    return {
      className: classItem.name,
      subjectName: subject.name,
      savedCount: dto.entries.length,
      auditedChanges: auditPayloads.length,
    };
  }

  /** Phụ huynh xem bảng điểm của con mình (Nghị định 13/2023/NĐ-CP) */
  async getMyChildrenGrades(user: JwtUserPayload, semesterId?: string) {
    const relations = await this.prisma.parentStudentRelation.findMany({
      where: {
        parentId: user.userId,
        student: { schoolId: user.schoolId },
      },
      include: {
        student: {
          include: {
            classes: { include: { class: { select: { name: true } } } },
            gradeEntries: {
              where: semesterId ? { semesterId } : undefined,
              include: { subject: { select: { id: true, name: true, code: true } } },
            },
          },
        },
      },
    });

    return relations.map((rel) => ({
      studentId: rel.student.id,
      studentCode: rel.student.studentCode,
      fullName: rel.student.fullName,
      className: rel.student.classes[0]?.class?.name ?? '',
      subjects: this.groupEntriesBySubject(rel.student.gradeEntries),
    }));
  }

  /** Học sinh xem bảng điểm cá nhân (không xem được điểm bạn khác) */
  async getMyGrades(user: JwtUserPayload, semesterId?: string) {
    const student = await this.prisma.student.findFirst({
      where: { userId: user.userId, schoolId: user.schoolId },
      include: {
        classes: { include: { class: { select: { name: true } } } },
        gradeEntries: {
          where: semesterId ? { semesterId } : undefined,
          include: { subject: { select: { id: true, name: true, code: true } } },
        },
      },
    });

    if (!student) {
      throw new NotFoundException('Không tìm thấy hồ sơ học sinh');
    }

    return {
      studentId: student.id,
      studentCode: student.studentCode,
      fullName: student.fullName,
      className: student.classes[0]?.class?.name ?? '',
      subjects: this.groupEntriesBySubject(student.gradeEntries),
    };
  }

  /** BGH khóa hoặc mở cổng nhập điểm cho một học kỳ + ghi AuditLog */
  async toggleSemesterLock(
    user: JwtUserPayload,
    semesterId: string,
    dto: ToggleGradeLockDto,
    ipAddress?: string,
  ) {
    const [semester, school] = await Promise.all([
      this.prisma.semester.findFirst({
        where: { id: semesterId, academicYear: { schoolId: user.schoolId } },
        include: { academicYear: { select: { name: true } } },
      }),
      this.prisma.school.findUnique({
        where: { id: user.schoolId },
        select: { settings: true },
      }),
    ]);

    if (!semester) {
      throw new NotFoundException('Không tìm thấy học kỳ thuộc trường này');
    }

    const settings = ((school?.settings as Record<string, any>) ?? {}) as Record<string, any>;
    const prevLocked: string[] = Array.isArray(settings.lockedSemesters)
      ? [...settings.lockedSemesters]
      : [];

    const nextSet = new Set(prevLocked);
    if (dto.locked) {
      nextSet.add(semesterId);
    } else {
      nextSet.delete(semesterId);
    }
    const nextLocked = Array.from(nextSet);

    await this.prisma.school.update({
      where: { id: user.schoolId },
      data: {
        settings: {
          ...settings,
          lockedSemesters: nextLocked,
        },
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: dto.locked ? 'LOCK_GRADEBOOK' : 'UNLOCK_GRADEBOOK',
      entityName: 'Semester',
      entityId: semesterId,
      oldValue: { locked: prevLocked.includes(semesterId) },
      newValue: {
        locked: dto.locked,
        semesterName: semester.name,
        academicYear: semester.academicYear.name,
        note: dto.note ?? null,
      },
      ipAddress,
    });

    return {
      semesterId,
      semesterName: semester.name,
      locked: dto.locked,
      lockedSemesters: nextLocked,
    };
  }

  /** Thống kê học lực toàn trường (tỷ lệ Giỏi, Khá, Trung bình, Yếu theo lớp) */
  async getSchoolAnalytics(schoolId: string, semesterId?: string, gradeLevel?: number) {
    const classes = await this.prisma.class.findMany({
      where: {
        schoolId,
        ...(gradeLevel ? { gradeLevel: Number(gradeLevel) } : {}),
      },
      include: {
        students: {
          include: {
            student: {
              include: {
                gradeEntries: {
                  where: semesterId ? { semesterId } : undefined,
                  include: { subject: { select: { id: true, name: true, code: true } } },
                },
              },
            },
          },
        },
      },
      orderBy: [{ gradeLevel: 'asc' }, { name: 'asc' }],
    });

    const totals = { gioi: 0, kha: 0, trungBinh: 0, yeu: 0, ungraded: 0, totalStudents: 0 };
    const byClass = classes.map((cls) => {
      const bucket = {
        classId: cls.id,
        className: cls.name,
        gradeLevel: cls.gradeLevel,
        totalStudents: cls.students.length,
        gioi: 0,
        kha: 0,
        trungBinh: 0,
        yeu: 0,
        ungraded: 0,
      };

      for (const cs of cls.students) {
        totals.totalStudents++;
        const grouped = this.groupEntriesBySubject(cs.student.gradeEntries);
        const avgs = grouped.map((g) => g.average).filter((v): v is number => v !== null);
        if (avgs.length === 0) {
          bucket.ungraded++;
          totals.ungraded++;
          continue;
        }
        const gpa = Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 10) / 10;
        if (gpa >= 8.0) {
          bucket.gioi++;
          totals.gioi++;
        } else if (gpa >= 6.5) {
          bucket.kha++;
          totals.kha++;
        } else if (gpa >= 5.0) {
          bucket.trungBinh++;
          totals.trungBinh++;
        } else {
          bucket.yeu++;
          totals.yeu++;
        }
      }

      return bucket;
    });

    const graded = totals.totalStudents - totals.ungraded;
    return {
      totals,
      rates: {
        gioi: graded > 0 ? Math.round((totals.gioi / graded) * 1000) / 10 : 0,
        kha: graded > 0 ? Math.round((totals.kha / graded) * 1000) / 10 : 0,
        trungBinh: graded > 0 ? Math.round((totals.trungBinh / graded) * 1000) / 10 : 0,
        yeu: graded > 0 ? Math.round((totals.yeu / graded) * 1000) / 10 : 0,
      },
      byClass,
    };
  }

  private groupEntriesBySubject(
    entries: Array<{
      subjectId: string;
      assessmentType: AssessmentType;
      score: any;
      comment: string | null;
      subject: { id: string; name: string; code: string };
    }>,
  ) {
    const map = new Map<
      string,
      {
        subjectId: string;
        subjectName: string;
        subjectCode: string;
        scores: Partial<Record<AssessmentType, number | null>>;
        comment: string;
      }
    >();

    for (const e of entries) {
      if (!map.has(e.subjectId)) {
        map.set(e.subjectId, {
          subjectId: e.subjectId,
          subjectName: e.subject.name,
          subjectCode: e.subject.code,
          scores: {},
          comment: '',
        });
      }
      const bucket = map.get(e.subjectId)!;
      bucket.scores[e.assessmentType] =
        e.score !== null && e.score !== undefined ? Number(e.score) : null;
      if (e.comment) bucket.comment = e.comment;
    }

    return Array.from(map.values()).map((b) => ({
      ...b,
      ...computeSubjectAverage(b.scores),
    }));
  }
}
