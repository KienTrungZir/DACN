import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateAssignmentDto } from '../dto/create-assignment.dto';

@Injectable()
export class AssignmentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(schoolId: string, classId?: string, teacherId?: string) {
    const where: any = {
      class: { schoolId },
    };
    if (classId) where.classId = classId;
    if (teacherId) where.teacherId = teacherId;

    const list = await this.prisma.teacherAssignment.findMany({
      where,
      include: {
        teacher: {
          include: { user: { select: { fullName: true, phone: true } } },
        },
        class: { select: { id: true, name: true, gradeLevel: true } },
        subject: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ class: { name: 'asc' } }, { subject: { name: 'asc' } }],
    });

    return list.map((a) => ({
      id: a.id,
      class: a.class,
      subject: a.subject,
      teacher: {
        id: a.teacher.id,
        teacherCode: a.teacher.teacherCode,
        fullName: a.teacher.user.fullName,
        phone: a.teacher.user.phone,
      },
    }));
  }

  async create(schoolId: string, dto: CreateAssignmentDto) {
    // Kiểm tra cả 3 thực thể đều thuộc cùng schoolId (Multi-tenant isolation)
    const [teacher, classItem, subject] = await Promise.all([
      this.prisma.teacher.findFirst({ where: { id: dto.teacherId, schoolId } }),
      this.prisma.class.findFirst({ where: { id: dto.classId, schoolId } }),
      this.prisma.subject.findFirst({ where: { id: dto.subjectId, schoolId } }),
    ]);

    if (!teacher) throw new BadRequestException('Giáo viên không thuộc trường này');
    if (!classItem) throw new BadRequestException('Lớp học không thuộc trường này');
    if (!subject) throw new BadRequestException('Môn học không thuộc trường này');

    const existing = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherId: dto.teacherId,
        classId: dto.classId,
        subjectId: dto.subjectId,
      },
    });
    if (existing) {
      throw new BadRequestException('Phân công giảng dạy này đã tồn tại');
    }

    return this.prisma.teacherAssignment.create({
      data: {
        teacherId: dto.teacherId,
        classId: dto.classId,
        subjectId: dto.subjectId,
      },
      include: {
        teacher: { include: { user: { select: { fullName: true } } } },
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
      },
    });
  }

  async delete(schoolId: string, assignmentId: string) {
    const existing = await this.prisma.teacherAssignment.findFirst({
      where: {
        id: assignmentId,
        class: { schoolId },
      },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy phân công giảng dạy');
    }

    await this.prisma.teacherAssignment.delete({ where: { id: assignmentId } });
    return { message: 'Đã xóa phân công giảng dạy' };
  }
}
