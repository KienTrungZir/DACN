import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateExamScheduleDto, CreateHomeworkDto } from './dto/learning.dto';

@Injectable()
export class LearningService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveStudentAndClassScope(user: {
    userId: string;
    schoolId: string;
    role: Role | string;
  }): Promise<{ studentId: string | null; classIds: string[]; gradeLevels: number[] }> {
    if (user.role === Role.STUDENT) {
      const stu = await this.prisma.student.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        include: {
          classes: { include: { class: { select: { id: true, gradeLevel: true } } } },
        },
      });
      if (!stu) return { studentId: null, classIds: [], gradeLevels: [] };
      return {
        studentId: stu.id,
        classIds: stu.classes.map((c) => c.class.id),
        gradeLevels: Array.from(new Set(stu.classes.map((c) => c.class.gradeLevel))),
      };
    }

    if (user.role === Role.PARENT) {
      const rels = await this.prisma.parentStudentRelation.findMany({
        where: { parentId: user.userId, student: { schoolId: user.schoolId } },
        include: {
          student: {
            include: {
              classes: { include: { class: { select: { id: true, gradeLevel: true } } } },
            },
          },
        },
      });
      const classIds = new Set<string>();
      const gradeLevels = new Set<number>();
      let firstStudentId: string | null = null;
      for (const r of rels) {
        if (!firstStudentId) firstStudentId = r.studentId;
        for (const c of r.student.classes) {
          classIds.add(c.class.id);
          gradeLevels.add(c.class.gradeLevel);
        }
      }
      return {
        studentId: firstStudentId,
        classIds: Array.from(classIds),
        gradeLevels: Array.from(gradeLevels),
      };
    }

    if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        include: {
          homeroomClasses: { select: { id: true, gradeLevel: true } },
          assignments: { include: { class: { select: { id: true, gradeLevel: true } } } },
        },
      });
      if (!teacher) return { studentId: null, classIds: [], gradeLevels: [] };
      const classIds = new Set<string>();
      const gradeLevels = new Set<number>();
      for (const c of teacher.homeroomClasses) {
        classIds.add(c.id);
        gradeLevels.add(c.gradeLevel);
      }
      for (const a of teacher.assignments) {
        classIds.add(a.class.id);
        gradeLevels.add(a.class.gradeLevel);
      }
      return {
        studentId: null,
        classIds: Array.from(classIds),
        gradeLevels: Array.from(gradeLevels),
      };
    }

    return { studentId: null, classIds: [], gradeLevels: [] };
  }

  async listHomeworks(
    user: { userId: string; schoolId: string; role: Role | string },
    classIdFilter?: string,
  ) {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    const scope = await this.resolveStudentAndClassScope(user);

    const where: any = { schoolId: user.schoolId };
    if (classIdFilter) {
      where.classId = classIdFilter;
    } else if (!isAdmin) {
      if (scope.classIds.length === 0) return [];
      where.classId = { in: scope.classIds };
    }

    const rows = await this.prisma.homework.findMany({
      where,
      include: {
        class: { select: { id: true, name: true, gradeLevel: true } },
        subject: { select: { id: true, name: true, code: true } },
        creator: { select: { id: true, fullName: true } },
        completions: scope.studentId
          ? { where: { studentId: scope.studentId }, select: { id: true, completedAt: true } }
          : { select: { id: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((hw) => ({
      id: hw.id,
      title: hw.title,
      description: hw.description,
      dueDate: hw.dueDate,
      class: hw.class,
      subject: hw.subject,
      creatorName: hw.creator?.fullName ?? 'Giáo viên',
      done: scope.studentId ? hw.completions.length > 0 : false,
      completionCount: hw.completions.length,
      createdAt: hw.createdAt,
    }));
  }

  async createHomework(
    user: { userId: string; schoolId: string; role: Role | string },
    dto: CreateHomeworkDto,
  ) {
    const cls = await this.prisma.class.findFirst({
      where: { id: dto.classId, schoolId: user.schoolId },
    });
    if (!cls) {
      throw new BadRequestException('Lớp học không thuộc trường này');
    }

    if (dto.subjectId) {
      const sub = await this.prisma.subject.findFirst({
        where: { id: dto.subjectId, schoolId: user.schoolId },
      });
      if (!sub) {
        throw new BadRequestException('Môn học không thuộc trường này');
      }
    }

    return this.prisma.homework.create({
      data: {
        schoolId: user.schoolId,
        classId: dto.classId,
        subjectId: dto.subjectId || null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        createdBy: user.userId,
      },
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
      },
    });
  }

  async toggleHomeworkCompletion(user: { userId: string; schoolId: string; role: Role | string }, homeworkId: string) {
    const hw = await this.prisma.homework.findFirst({
      where: { id: homeworkId, schoolId: user.schoolId },
    });
    if (!hw) {
      throw new NotFoundException('Không tìm thấy bài tập về nhà');
    }

    const scope = await this.resolveStudentAndClassScope(user);
    if (!scope.studentId) {
      throw new ForbiddenException('Chỉ tài khoản Học sinh (hoặc Phụ huynh của học sinh) mới đánh dấu hoàn thành bài tập');
    }

    const existing = await this.prisma.homeworkCompletion.findUnique({
      where: {
        homeworkId_studentId: {
          homeworkId,
          studentId: scope.studentId,
        },
      },
    });

    if (existing) {
      await this.prisma.homeworkCompletion.delete({ where: { id: existing.id } });
      return { homeworkId, done: false };
    }

    await this.prisma.homeworkCompletion.create({
      data: {
        schoolId: user.schoolId,
        homeworkId,
        studentId: scope.studentId,
      },
    });
    return { homeworkId, done: true };
  }

  async deleteHomework(user: { userId: string; schoolId: string; role: Role | string }, homeworkId: string) {
    const existing = await this.prisma.homework.findFirst({
      where: { id: homeworkId, schoolId: user.schoolId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy bài tập');
    }
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    if (!isAdmin && existing.createdBy !== user.userId) {
      throw new ForbiddenException('Bạn chỉ có thể xóa bài tập do mình giao');
    }

    await this.prisma.homework.delete({ where: { id: homeworkId } });
    return { deleted: true, id: homeworkId };
  }

  async listExams(
    user: { userId: string; schoolId: string; role: Role | string },
    classIdFilter?: string,
  ) {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    const scope = await this.resolveStudentAndClassScope(user);

    const where: any = { schoolId: user.schoolId };
    if (classIdFilter) {
      where.classId = classIdFilter;
    } else if (!isAdmin && (user.role === Role.STUDENT || user.role === Role.PARENT)) {
      where.OR = [
        { classId: null, gradeLevel: null },
        ...(scope.classIds.length > 0 ? [{ classId: { in: scope.classIds } }] : []),
        ...(scope.gradeLevels.length > 0
          ? [{ classId: null, gradeLevel: { in: scope.gradeLevels } }]
          : []),
      ];
    }

    const rows = await this.prisma.examSchedule.findMany({
      where,
      include: {
        class: { select: { id: true, name: true, gradeLevel: true } },
        subject: { select: { id: true, name: true, code: true } },
        semester: { select: { id: true, name: true } },
      },
      orderBy: [{ examDate: 'asc' }],
    });

    return rows;
  }

  async createExam(
    user: { userId: string; schoolId: string; role: Role | string },
    dto: CreateExamScheduleDto,
  ) {
    if (dto.classId) {
      const cls = await this.prisma.class.findFirst({
        where: { id: dto.classId, schoolId: user.schoolId },
      });
      if (!cls) throw new BadRequestException('Lớp học không thuộc trường này');
    }

    return this.prisma.examSchedule.create({
      data: {
        schoolId: user.schoolId,
        classId: dto.classId || null,
        gradeLevel: dto.gradeLevel ?? null,
        subjectId: dto.subjectId || null,
        semesterId: dto.semesterId || null,
        title: dto.title.trim(),
        examDate: new Date(dto.examDate),
        timeSlot: dto.timeSlot.trim(),
        room: dto.room.trim(),
        notes: dto.notes?.trim() || null,
      },
      include: {
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
      },
    });
  }

  async deleteExam(schoolId: string, examId: string) {
    const existing = await this.prisma.examSchedule.findFirst({
      where: { id: examId, schoolId },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy lịch thi');

    await this.prisma.examSchedule.delete({ where: { id: examId } });
    return { deleted: true, id: examId };
  }
}
