import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateClassDto } from '../dto/create-class.dto';
import { UpdateClassDto } from '../dto/update-class.dto';

@Injectable()
export class ClassesService {
  constructor(private prisma: PrismaService) {}

  async findAll(schoolId: string, academicYearId?: string, gradeLevel?: number) {
    const where: any = { schoolId };

    if (academicYearId) {
      where.academicYearId = academicYearId;
    }

    if (gradeLevel) {
      where.gradeLevel = Number(gradeLevel);
    }

    const classes = await this.prisma.class.findMany({
      where,
      include: {
        homeroomTeacher: {
          include: {
            user: {
              select: { fullName: true, phone: true, avatarUrl: true },
            },
          },
        },
        academicYear: {
          select: { id: true, name: true, isCurrent: true },
        },
        _count: {
          select: { students: true },
        },
      },
      orderBy: [{ gradeLevel: 'asc' }, { name: 'asc' }],
    });

    return classes.map((c) => ({
      id: c.id,
      name: c.name,
      gradeLevel: c.gradeLevel,
      roomNumber: c.roomNumber,
      academicYear: c.academicYear,
      homeroomTeacher: c.homeroomTeacher
        ? {
            id: c.homeroomTeacher.id,
            teacherCode: c.homeroomTeacher.teacherCode,
            fullName: c.homeroomTeacher.user.fullName,
            phone: c.homeroomTeacher.user.phone,
            avatarUrl: c.homeroomTeacher.user.avatarUrl,
          }
        : null,
      studentCount: c._count.students,
    }));
  }

  async getStats(schoolId: string, academicYearId?: string) {
    const where: any = { schoolId };
    if (academicYearId) {
      where.academicYearId = academicYearId;
    }

    const classes = await this.prisma.class.findMany({
      where,
      include: {
        _count: { select: { students: true } },
      },
    });

    const totalClasses = classes.length;
    const totalStudents = classes.reduce((sum, c) => sum + c._count.students, 0);
    const unassignedClasses = classes.filter((c) => !c.homeroomTeacherId).length;

    return {
      totalClasses,
      totalStudents,
      unassignedClasses,
    };
  }

  async findOne(schoolId: string, classId: string) {
    const classItem = await this.prisma.class.findFirst({
      where: { id: classId, schoolId },
      include: {
        homeroomTeacher: {
          include: { user: true },
        },
        academicYear: true,
        students: {
          include: {
            student: true,
          },
          orderBy: { rollNumber: 'asc' },
        },
        assignments: {
          include: {
            subject: true,
            teacher: { include: { user: true } },
          },
        },
      },
    });

    if (!classItem) {
      throw new NotFoundException('Không tìm thấy lớp học');
    }

    return classItem;
  }

  async create(schoolId: string, dto: CreateClassDto) {
    // 1. Kiểm tra xem niên khóa có thuộc trường này không
    const year = await this.prisma.academicYear.findFirst({
      where: { id: dto.academicYearId, schoolId },
    });
    if (!year) {
      throw new BadRequestException('Niên khóa không hợp lệ');
    }

    // 2. Kiểm tra trùng tên lớp trong cùng 1 niên khóa
    const existing = await this.prisma.class.findFirst({
      where: {
        schoolId,
        academicYearId: dto.academicYearId,
        name: dto.name,
      },
    });
    if (existing) {
      throw new BadRequestException(`Lớp ${dto.name} đã tồn tại trong niên khóa ${year.name}`);
    }

    // 3. Nếu có gán GVCN, kiểm tra GV đó có thuộc trường không
    if (dto.homeroomTeacherId) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { id: dto.homeroomTeacherId, schoolId },
      });
      if (!teacher) {
        throw new BadRequestException('Giáo viên chủ nhiệm không hợp lệ');
      }
    }

    return this.prisma.class.create({
      data: {
        schoolId,
        name: dto.name,
        gradeLevel: dto.gradeLevel,
        roomNumber: dto.roomNumber,
        academicYearId: dto.academicYearId,
        homeroomTeacherId: dto.homeroomTeacherId || null,
      },
      include: {
        homeroomTeacher: {
          include: { user: { select: { fullName: true } } },
        },
      },
    });
  }

  async update(schoolId: string, classId: string, dto: UpdateClassDto) {
    const classItem = await this.prisma.class.findFirst({
      where: { id: classId, schoolId },
    });

    if (!classItem) {
      throw new NotFoundException('Không tìm thấy lớp học');
    }

    if (dto.name && dto.name !== classItem.name) {
      const existing = await this.prisma.class.findFirst({
        where: {
          schoolId,
          academicYearId: classItem.academicYearId,
          name: dto.name,
          id: { not: classId },
        },
      });
      if (existing) {
        throw new BadRequestException(`Tên lớp ${dto.name} đã tồn tại`);
      }
    }

    return this.prisma.class.update({
      where: { id: classId },
      data: {
        name: dto.name,
        gradeLevel: dto.gradeLevel,
        roomNumber: dto.roomNumber,
        homeroomTeacherId: dto.homeroomTeacherId,
      },
    });
  }

  async delete(schoolId: string, classId: string) {
    const classItem = await this.prisma.class.findFirst({
      where: { id: classId, schoolId },
      include: {
        _count: { select: { students: true } },
      },
    });

    if (!classItem) {
      throw new NotFoundException('Không tìm thấy lớp học');
    }

    if (classItem._count.students > 0) {
      throw new BadRequestException(`Không thể xóa lớp ${classItem.name} vì đang có ${classItem._count.students} học sinh`);
    }

    await this.prisma.class.delete({
      where: { id: classId },
    });

    return { message: `Đã xóa lớp ${classItem.name} thành công` };
  }
}
