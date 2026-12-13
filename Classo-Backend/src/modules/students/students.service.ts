import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';

@Injectable()
export class StudentsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async findAll(schoolId: string, classId?: string, search?: string) {
    const where: any = { schoolId };

    if (classId) {
      where.classes = { some: { classId } };
    }

    if (search && search.trim()) {
      where.OR = [
        { fullName: { contains: search.trim(), mode: 'insensitive' } },
        { studentCode: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    const students = await this.prisma.student.findMany({
      where,
      include: {
        classes: {
          include: { class: { select: { id: true, name: true, gradeLevel: true } } },
        },
        parents: {
          include: {
            parent: { select: { id: true, fullName: true, phone: true, email: true } },
          },
        },
      },
      orderBy: [{ studentCode: 'asc' }],
    });

    return students.map((s) => ({
      id: s.id,
      studentCode: s.studentCode,
      fullName: s.fullName,
      dateOfBirth: s.dateOfBirth,
      gender: s.gender,
      address: s.address,
      status: s.status,
      currentClass: s.classes[0]?.class || null,
      rollNumber: s.classes[0]?.rollNumber || null,
      parents: s.parents.map((p) => ({
        id: p.parent.id,
        fullName: p.parent.fullName,
        phone: p.parent.phone,
        relationship: p.relationship,
        isPrimaryContact: p.isPrimaryContact,
      })),
    }));
  }

  async findMyChildren(schoolId: string, parentUserId: string) {
    const relations = await this.prisma.parentStudentRelation.findMany({
      where: {
        parentId: parentUserId,
        student: { schoolId },
      },
      include: {
        student: {
          include: {
            classes: {
              include: { class: { select: { id: true, name: true, gradeLevel: true } } },
            },
          },
        },
      },
    });

    return relations.map((r) => ({
      id: r.student.id,
      studentCode: r.student.studentCode,
      fullName: r.student.fullName,
      dateOfBirth: r.student.dateOfBirth,
      gender: r.student.gender,
      relationship: r.relationship,
      currentClass: r.student.classes[0]?.class || null,
    }));
  }

  async findOne(schoolId: string, studentId: string, requester: { userId: string; role: string }) {
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId },
      include: {
        classes: {
          include: { class: true },
        },
        parents: {
          include: {
            parent: { select: { id: true, fullName: true, phone: true, email: true } },
          },
        },
      },
    });

    if (!student) {
      throw new NotFoundException('Không tìm thấy hồ sơ học sinh');
    }

    // Bảo vệ dữ liệu trẻ em (Nghị định 13/2023/NĐ-CP): Phụ huynh chỉ được xem hồ sơ con mình
    if (requester.role === Role.PARENT) {
      const isParent = student.parents.some((p) => p.parentId === requester.userId);
      if (!isParent) {
        throw new ForbiddenException('Bạn chỉ có quyền xem hồ sơ của con mình');
      }
    }

    if (requester.role === Role.STUDENT && student.userId !== requester.userId) {
      throw new ForbiddenException('Bạn chỉ có quyền xem hồ sơ cá nhân');
    }

    return student;
  }

  /**
   * Tạo hồ sơ học sinh + xếp lớp + liên kết phụ huynh trong một transaction dùng chung cho CRUD & Import hàng loạt.
   */
  async createInTransaction(
    tx: Prisma.TransactionClient,
    schoolId: string,
    dto: CreateStudentDto,
    passwordHash: string,
  ) {
    const student = await tx.student.create({
      data: {
        schoolId,
        studentCode: dto.studentCode,
        fullName: dto.fullName,
        dateOfBirth: new Date(dto.dateOfBirth),
        gender: dto.gender,
        address: dto.address || null,
      },
    });

    if (dto.classId) {
      const countInClass = await tx.classStudent.count({ where: { classId: dto.classId } });
      await tx.classStudent.create({
        data: {
          classId: dto.classId,
          studentId: student.id,
          rollNumber: countInClass + 1,
        },
      });
    }

    if (dto.parentPhone && dto.parentFullName) {
      let parentUser = await tx.user.findUnique({ where: { phone: dto.parentPhone } });
      if (!parentUser) {
        parentUser = await tx.user.create({
          data: {
            phone: dto.parentPhone,
            fullName: dto.parentFullName,
            passwordHash,
          },
        });
      }

      await tx.userSchoolRole.upsert({
        where: {
          userId_schoolId_role: {
            userId: parentUser.id,
            schoolId,
            role: Role.PARENT,
          },
        },
        update: {},
        create: {
          userId: parentUser.id,
          schoolId,
          role: Role.PARENT,
        },
      });

      await tx.parentStudentRelation.create({
        data: {
          parentId: parentUser.id,
          studentId: student.id,
          relationship: dto.parentRelationship || 'Phụ huynh',
          isPrimaryContact: true,
        },
      });
    }

    return student;
  }

  async create(schoolId: string, dto: CreateStudentDto) {
    const existingCode = await this.prisma.student.findFirst({
      where: { schoolId, studentCode: dto.studentCode },
    });
    if (existingCode) {
      throw new BadRequestException(`Mã học sinh ${dto.studentCode} đã tồn tại trong trường`);
    }

    if (dto.classId) {
      const classItem = await this.prisma.class.findFirst({
        where: { id: dto.classId, schoolId },
      });
      if (!classItem) {
        throw new BadRequestException('Lớp học không hợp lệ hoặc không thuộc trường này');
      }
    }

    const defaultPasswordHash = await argon2.hash('Password@123');

    return this.prisma.$transaction((tx) =>
      this.createInTransaction(tx, schoolId, dto, defaultPasswordHash),
    );
  }

  async update(schoolId: string, studentId: string, dto: UpdateStudentDto) {
    const existing = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ học sinh');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.student.update({
        where: { id: studentId },
        data: {
          fullName: dto.fullName,
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
          gender: dto.gender,
          address: dto.address,
          status: dto.status,
        },
      });

      if (dto.classId) {
        const targetClass = await tx.class.findFirst({ where: { id: dto.classId, schoolId } });
        if (!targetClass) {
          throw new BadRequestException('Lớp chuyển đến không thuộc trường này');
        }
        await tx.classStudent.deleteMany({ where: { studentId } });
        const count = await tx.classStudent.count({ where: { classId: dto.classId } });
        await tx.classStudent.create({
          data: { classId: dto.classId, studentId, rollNumber: count + 1 },
        });
      }

      if (dto.parentPhone && dto.parentFullName) {
        const defaultPw = await argon2.hash('Password@123');
        let parentUser = await tx.user.findUnique({ where: { phone: dto.parentPhone } });
        if (!parentUser) {
          parentUser = await tx.user.create({
            data: {
              phone: dto.parentPhone,
              fullName: dto.parentFullName,
              passwordHash: defaultPw,
            },
          });
        } else if (parentUser.fullName !== dto.parentFullName) {
          parentUser = await tx.user.update({
            where: { id: parentUser.id },
            data: { fullName: dto.parentFullName },
          });
        }

        await tx.userSchoolRole.upsert({
          where: {
            userId_schoolId_role: {
              userId: parentUser.id,
              schoolId,
              role: Role.PARENT,
            },
          },
          update: {},
          create: { userId: parentUser.id, schoolId, role: Role.PARENT },
        });

        await tx.parentStudentRelation.deleteMany({ where: { studentId } });
        await tx.parentStudentRelation.create({
          data: {
            parentId: parentUser.id,
            studentId,
            relationship: dto.parentRelationship || 'Phụ huynh',
            isPrimaryContact: true,
          },
        });
      }

      return updated;
    });
  }

  async delete(
    schoolId: string,
    studentId: string,
    actorUserId?: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hồ sơ học sinh');
    }

    await this.prisma.student.delete({ where: { id: studentId } });

    if (actorUserId) {
      await this.auditService.log({
        schoolId,
        userId: actorUserId,
        action: 'DELETE_STUDENT',
        entityName: 'Student',
        entityId: studentId,
        oldValue: {
          studentCode: existing.studentCode,
          fullName: existing.fullName,
        },
        ipAddress,
      });
    }

    return {
      deleted: true,
      id: studentId,
      message: `Đã xóa hồ sơ học sinh ${existing.fullName} (${existing.studentCode})`,
    };
  }
}
