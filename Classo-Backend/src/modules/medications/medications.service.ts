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
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  CreateMedicationLogDto,
  CreateMedicationRequestDto,
  ReviewMedicationDto,
} from './dto/medication.dto';

const MAX_MEDICATION_DAYS = 14;

@Injectable()
export class MedicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  private toUtcDate(dateStr: string): Date {
    return new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`);
  }

  /** Phụ huynh gửi phiếu dặn thuốc (BẮT BUỘC ngày bắt đầu, ngày kết thúc và ảnh đơn thuốc) */
  async submit(user: JwtUserPayload, dto: CreateMedicationRequestDto) {
    const relation = await this.prisma.parentStudentRelation.findFirst({
      where: {
        parentId: user.userId,
        studentId: dto.studentId,
        student: { schoolId: user.schoolId },
      },
      include: {
        student: {
          include: {
            classes: {
              include: {
                class: {
                  include: { homeroomTeacher: { select: { userId: true } } },
                },
              },
            },
          },
        },
      },
    });
    if (!relation) {
      throw new ForbiddenException('Bạn chỉ có quyền gửi phiếu dặn thuốc cho con mình.');
    }

    if (!dto.prescriptionImageUrl || dto.prescriptionImageUrl.trim().length < 10) {
      throw new BadRequestException('Bắt buộc đính kèm ảnh đơn thuốc của bác sĩ.');
    }

    const startDate = this.toUtcDate(dto.startDate);
    const endDate = this.toUtcDate(dto.endDate);
    if (endDate.getTime() < startDate.getTime()) {
      throw new BadRequestException('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.');
    }
    const diffDays =
      Math.floor((endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    if (diffDays > MAX_MEDICATION_DAYS) {
      throw new BadRequestException(
        `Mỗi phiếu dặn thuốc tối đa ${MAX_MEDICATION_DAYS} ngày liên tục.`,
      );
    }

    const created = await this.prisma.medicationRequest.create({
      data: {
        schoolId: user.schoolId,
        studentId: dto.studentId,
        parentId: user.userId,
        medicineName: dto.medicineName.trim(),
        dosage: dto.dosage.trim(),
        scheduleTimes: dto.scheduleTimes,
        startDate,
        endDate,
        prescriptionImageUrl: dto.prescriptionImageUrl.trim(),
        allergyNotes: dto.allergyNotes?.trim() || null,
        status: 'PENDING_NURSE',
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'SUBMIT_MEDICATION_REQUEST',
      entityName: 'MedicationRequest',
      entityId: created.id,
      newValue: {
        studentName: relation.student.fullName,
        medicineName: created.medicineName,
        startDate: dto.startDate,
        endDate: dto.endDate,
      },
    });

    // Thông báo tới Y tế trường & GVCN
    const nurses = await this.prisma.userSchoolRole.findMany({
      where: {
        schoolId: user.schoolId,
        role: { in: [Role.SCHOOL_NURSE, Role.SCHOOL_ADMIN] },
      },
      select: { userId: true },
    });
    const notifyUsers = new Set(nurses.map((n) => n.userId));
    const hrUserId = relation.student.classes[0]?.class?.homeroomTeacher?.userId;
    if (hrUserId) notifyUsers.add(hrUserId);

    for (const uid of notifyUsers) {
      this.realtimeGateway.emitToUser(uid, 'medication:submitted', {
        id: created.id,
        studentName: relation.student.fullName,
        medicineName: created.medicineName,
        startDate: dto.startDate,
        endDate: dto.endDate,
      });
    }

    return created;
  }

  /** Phụ huynh xem danh sách phiếu dặn thuốc & lịch sử đã cho uống của con */
  async listForParent(user: JwtUserPayload) {
    const rels = await this.prisma.parentStudentRelation.findMany({
      where: { parentId: user.userId, student: { schoolId: user.schoolId } },
      select: { studentId: true },
    });
    const studentIds = rels.map((r) => r.studentId);
    if (studentIds.length === 0) return [];

    const rows = await this.prisma.medicationRequest.findMany({
      where: { schoolId: user.schoolId, studentId: { in: studentIds } },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            classes: { select: { class: { select: { name: true } } } },
          },
        },
        reviewer: { select: { fullName: true } },
        logs: {
          include: { administerer: { select: { fullName: true } } },
          orderBy: { administeredAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => this.formatRequest(r));
  }

  /** Y tế trường / BGH / GVCN xem hàng đợi duyệt & danh sách uống thuốc hôm nay */
  async listInbox(user: JwtUserPayload, statusFilter?: string) {
    const where: any = { schoolId: user.schoolId };
    if (statusFilter && statusFilter !== 'ALL') {
      where.status = statusFilter;
    }

    if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        include: { homeroomClasses: { select: { id: true } } },
      });
      const classIds = teacher?.homeroomClasses.map((c) => c.id) ?? [];
      if (classIds.length === 0) return [];
      where.student = { classes: { some: { classId: { in: classIds } } } };
    }

    const rows = await this.prisma.medicationRequest.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            classes: { select: { class: { select: { name: true } } } },
          },
        },
        parent: { select: { id: true, fullName: true, phone: true } },
        reviewer: { select: { fullName: true } },
        logs: {
          include: { administerer: { select: { fullName: true } } },
          orderBy: { administeredAt: 'desc' },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((r) => this.formatRequest(r));
  }

  /** Chỉ Y tế trường (SCHOOL_NURSE) hoặc BGH (SCHOOL_ADMIN) được duyệt đơn thuốc */
  async review(
    user: JwtUserPayload,
    requestId: string,
    dto: ReviewMedicationDto,
    ipAddress?: string,
  ) {
    if (
      user.role !== Role.SCHOOL_NURSE &&
      user.role !== Role.SCHOOL_ADMIN &&
      user.role !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException('Chỉ bộ phận Y tế trường hoặc Ban Giám Hiệu được duyệt đơn thuốc.');
    }

    const existing = await this.prisma.medicationRequest.findFirst({
      where: { id: requestId, schoolId: user.schoolId },
      include: { student: { select: { fullName: true } } },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy phiếu dặn thuốc.');

    const updated = await this.prisma.medicationRequest.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        reviewedBy: user.userId,
        reviewedAt: new Date(),
        nurseNote: dto.nurseNote?.trim() || null,
      },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            classes: { select: { class: { select: { name: true } } } },
          },
        },
        parent: { select: { id: true, fullName: true, phone: true } },
        reviewer: { select: { fullName: true } },
        logs: {
          include: { administerer: { select: { fullName: true } } },
          orderBy: { administeredAt: 'desc' },
        },
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: dto.status === 'APPROVED' ? 'APPROVE_MEDICATION' : 'REJECT_MEDICATION',
      entityName: 'MedicationRequest',
      entityId: existing.id,
      oldValue: { status: existing.status },
      newValue: { status: dto.status, nurseNote: dto.nurseNote },
      ipAddress,
    });

    this.realtimeGateway.emitToUser(existing.parentId, 'medication:reviewed', {
      id: existing.id,
      studentName: existing.student.fullName,
      medicineName: existing.medicineName,
      status: dto.status,
      nurseNote: dto.nurseNote ?? null,
    });

    return this.formatRequest(updated);
  }

  /** Y tế trường / GVCN ghi nhận đã cho học sinh uống thuốc theo từng cữ */
  async recordAdministration(
    user: JwtUserPayload,
    requestId: string,
    dto: CreateMedicationLogDto,
  ) {
    const existing = await this.prisma.medicationRequest.findFirst({
      where: { id: requestId, schoolId: user.schoolId },
      include: { student: { select: { fullName: true } } },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy phiếu dặn thuốc.');
    if (existing.status !== 'APPROVED') {
      throw new BadRequestException(
        'Chỉ được ghi nhận cho uống thuốc khi Y tế trường đã phê duyệt đơn thuốc.',
      );
    }

    const adminDate = this.toUtcDate(dto.administeredDate);
    if (
      adminDate.getTime() < existing.startDate.getTime() ||
      adminDate.getTime() > existing.endDate.getTime()
    ) {
      throw new BadRequestException(
        'Ngày cho uống thuốc nằm ngoài khoảng thời gian hiệu lực của đơn thuốc.',
      );
    }

    const log = await this.prisma.medicationLog.create({
      data: {
        schoolId: user.schoolId,
        requestId: existing.id,
        administeredDate: adminDate,
        timeSlot: dto.timeSlot.trim(),
        administeredBy: user.userId,
        status: dto.status,
        note: dto.note?.trim() || null,
      },
      include: { administerer: { select: { fullName: true } } },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'ADMINISTER_MEDICATION',
      entityName: 'MedicationLog',
      entityId: log.id,
      newValue: {
        requestId: existing.id,
        studentName: existing.student.fullName,
        timeSlot: log.timeSlot,
        status: log.status,
      },
    });

    this.realtimeGateway.emitToUser(existing.parentId, 'medication:administered', {
      requestId: existing.id,
      studentName: existing.student.fullName,
      medicineName: existing.medicineName,
      timeSlot: log.timeSlot,
      status: log.status,
      administeredBy: log.administerer.fullName,
      administeredAt: log.administeredAt.toISOString(),
    });

    return {
      id: log.id,
      administeredDate: log.administeredDate.toISOString().slice(0, 10),
      timeSlot: log.timeSlot,
      status: log.status,
      note: log.note,
      administeredBy: log.administerer.fullName,
      administeredAt: log.administeredAt.toISOString(),
    };
  }

  private formatRequest(r: any) {
    return {
      id: r.id,
      studentId: r.student.id,
      studentCode: r.student.studentCode,
      studentName: r.student.fullName,
      className: r.student.classes?.[0]?.class?.name ?? '—',
      parentName: r.parent?.fullName ?? null,
      parentPhone: r.parent?.phone ?? null,
      medicineName: r.medicineName,
      dosage: r.dosage,
      scheduleTimes: Array.isArray(r.scheduleTimes) ? r.scheduleTimes : [],
      startDate: r.startDate.toISOString().slice(0, 10),
      endDate: r.endDate.toISOString().slice(0, 10),
      prescriptionImageUrl: r.prescriptionImageUrl,
      allergyNotes: r.allergyNotes,
      status: r.status,
      reviewerName: r.reviewer?.fullName ?? null,
      reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
      nurseNote: r.nurseNote,
      createdAt: r.createdAt.toISOString(),
      logs: (r.logs ?? []).map((l: any) => ({
        id: l.id,
        administeredDate: l.administeredDate.toISOString().slice(0, 10),
        timeSlot: l.timeSlot,
        status: l.status,
        note: l.note,
        administeredBy: l.administerer?.fullName ?? 'Y tế trường',
        administeredAt: l.administeredAt.toISOString(),
      })),
    };
  }
}
