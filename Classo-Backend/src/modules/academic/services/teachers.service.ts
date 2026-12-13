import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateTeacherDto } from '../dto/create-teacher.dto';
import { UpdateTeacherDto } from '../dto/update-teacher.dto';

@Injectable()
export class TeachersService {
  constructor(private prisma: PrismaService) {}

  async findAll(schoolId: string) {
    const teachers = await this.prisma.teacher.findMany({
      where: { schoolId },
      include: {
        user: {
          select: { fullName: true, phone: true, email: true, avatarUrl: true },
        },
        homeroomClasses: {
          select: { id: true, name: true, gradeLevel: true },
        },
        assignments: {
          include: {
            class: { select: { id: true, name: true, gradeLevel: true } },
            subject: { select: { id: true, name: true, code: true } },
          },
        },
      },
      orderBy: { teacherCode: 'asc' },
    });

    return teachers.map((t) => ({
      id: t.id,
      teacherCode: t.teacherCode,
      fullName: t.user.fullName,
      phone: t.user.phone,
      email: t.user.email,
      avatarUrl: t.user.avatarUrl,
      specialtySubject: t.specialtySubject,
      qualification: t.qualification,
      homeroomClass: t.homeroomClasses[0] || null,
      assignments: t.assignments.map((a) => ({
        id: a.id,
        class: a.class,
        subject: a.subject,
      })),
    }));
  }

  async create(schoolId: string, dto: CreateTeacherDto) {
    // 1. Kiểm tra trùng mã giáo viên trong trường
    const existingCode = await this.prisma.teacher.findFirst({
      where: { schoolId, teacherCode: dto.teacherCode },
    });
    if (existingCode) {
      throw new BadRequestException(`Mã giáo viên ${dto.teacherCode} đã tồn tại trong trường`);
    }

    // 2. Kiểm tra trùng SĐT
    const existingPhone = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
    if (existingPhone) {
      throw new BadRequestException(`Số điện thoại ${dto.phone} đã được đăng ký`);
    }

    const passwordHash = await argon2.hash(dto.password || 'Password@123');

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          phone: dto.phone,
          email: dto.email || null,
          fullName: dto.fullName,
          passwordHash,
        },
      });

      await tx.userSchoolRole.create({
        data: {
          userId: user.id,
          schoolId,
          role: Role.TEACHER,
        },
      });

      const teacher = await tx.teacher.create({
        data: {
          userId: user.id,
          schoolId,
          teacherCode: dto.teacherCode,
          specialtySubject: dto.specialtySubject || null,
          qualification: dto.qualification || null,
        },
        include: {
          user: { select: { fullName: true, phone: true, email: true } },
        },
      });

      return {
        id: teacher.id,
        teacherCode: teacher.teacherCode,
        fullName: teacher.user.fullName,
        phone: teacher.user.phone,
        email: teacher.user.email,
        specialtySubject: teacher.specialtySubject,
        qualification: teacher.qualification,
      };
    });
  }

  async update(schoolId: string, teacherId: string, dto: UpdateTeacherDto) {
    const existing = await this.prisma.teacher.findFirst({
      where: { id: teacherId, schoolId },
      include: { user: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ giáo viên trong trường');
    }

    if (dto.teacherCode && dto.teacherCode !== existing.teacherCode) {
      const dupCode = await this.prisma.teacher.findFirst({
        where: { schoolId, teacherCode: dto.teacherCode, id: { not: teacherId } },
      });
      if (dupCode) {
        throw new BadRequestException(`Mã giáo viên ${dto.teacherCode} đã tồn tại`);
      }
    }

    if (dto.phone && dto.phone !== existing.user.phone) {
      const dupPhone = await this.prisma.user.findFirst({
        where: { phone: dto.phone, id: { not: existing.userId } },
      });
      if (dupPhone) {
        throw new BadRequestException(`Số điện thoại ${dto.phone} đã được sử dụng`);
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          fullName: dto.fullName ?? existing.user.fullName,
          phone: dto.phone ?? existing.user.phone,
          email: dto.email !== undefined ? dto.email || null : existing.user.email,
        },
      });

      const updated = await tx.teacher.update({
        where: { id: teacherId },
        data: {
          teacherCode: dto.teacherCode ?? existing.teacherCode,
          specialtySubject:
            dto.specialtySubject !== undefined
              ? dto.specialtySubject || null
              : existing.specialtySubject,
          qualification:
            dto.qualification !== undefined ? dto.qualification || null : existing.qualification,
        },
        include: {
          user: { select: { fullName: true, phone: true, email: true } },
          homeroomClasses: { select: { id: true, name: true, gradeLevel: true } },
        },
      });

      return {
        id: updated.id,
        teacherCode: updated.teacherCode,
        fullName: updated.user.fullName,
        phone: updated.user.phone,
        email: updated.user.email,
        specialtySubject: updated.specialtySubject,
        qualification: updated.qualification,
        homeroomClass: updated.homeroomClasses[0] || null,
      };
    });
  }

  async delete(schoolId: string, teacherId: string) {
    const existing = await this.prisma.teacher.findFirst({
      where: { id: teacherId, schoolId },
      include: { user: { select: { fullName: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ giáo viên trong trường');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.class.updateMany({
        where: { schoolId, homeroomTeacherId: teacherId },
        data: { homeroomTeacherId: null },
      });
      await tx.teacherAssignment.deleteMany({ where: { teacherId } });
      await tx.teacher.delete({ where: { id: teacherId } });
    });

    return {
      deleted: true,
      id: teacherId,
      message: `Đã xóa hồ sơ giáo viên ${existing.user.fullName}`,
    };
  }
}
