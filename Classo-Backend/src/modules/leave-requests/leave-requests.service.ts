import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AttendanceStatus, LeaveStatus, Role } from '@prisma/client';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { ReviewLeaveRequestDto } from './dto/review-leave-request.dto';

const MAX_LEAVE_DAYS = 30;

@Injectable()
export class LeaveRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  private toUtcDate(dateStr: string): Date {
    return new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`);
  }

  private enumerateDates(fromDate: Date, toDate: Date): Date[] {
    const dates: Date[] = [];
    const cursor = new Date(fromDate.getTime());
    while (cursor.getTime() <= toDate.getTime()) {
      dates.push(new Date(cursor.getTime()));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return dates;
  }

  /** Phụ huynh nộp đơn xin phép nghỉ học cho con */
  async submit(user: JwtUserPayload, dto: CreateLeaveRequestDto) {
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
      throw new ForbiddenException('Bạn chỉ có quyền nộp đơn xin nghỉ cho con của mình');
    }

    const fromDate = this.toUtcDate(dto.fromDate);
    const toDate = this.toUtcDate(dto.toDate);
    if (fromDate.getTime() > toDate.getTime()) {
      throw new BadRequestException('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    }

    const dates = this.enumerateDates(fromDate, toDate);
    if (dates.length > MAX_LEAVE_DAYS) {
      throw new BadRequestException(`Một đơn xin nghỉ tối đa ${MAX_LEAVE_DAYS} ngày`);
    }

    const leave = await this.prisma.leaveRequest.create({
      data: {
        schoolId: user.schoolId,
        studentId: dto.studentId,
        fromDate,
        toDate,
        reason: dto.reason.trim(),
        attachments: dto.attachments ?? [],
        status: LeaveStatus.PENDING,
      },
    });

    const currentClass = relation.student.classes[0]?.class;
    const homeroomTeacherUserId = currentClass?.homeroomTeacher?.userId;

    if (homeroomTeacherUserId) {
      this.realtimeGateway.emitToUser(homeroomTeacherUserId, 'leave:submitted', {
        leaveId: leave.id,
        studentName: relation.student.fullName,
        className: currentClass?.name ?? '',
        fromDate: dto.fromDate,
        toDate: dto.toDate,
        reason: leave.reason,
      });
    }

    return leave;
  }

  /** Phụ huynh xem danh sách đơn xin nghỉ của các con mình */
  async findMyChildrenRequests(user: JwtUserPayload) {
    const requests = await this.prisma.leaveRequest.findMany({
      where: {
        schoolId: user.schoolId,
        student: {
          parents: { some: { parentId: user.userId } },
        },
      },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            classes: { include: { class: { select: { name: true } } } },
          },
        },
        reviewer: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return requests.map((r) => ({
      id: r.id,
      studentId: r.student.id,
      studentCode: r.student.studentCode,
      studentName: r.student.fullName,
      className: r.student.classes[0]?.class?.name ?? '',
      fromDate: r.fromDate.toISOString().slice(0, 10),
      toDate: r.toDate.toISOString().slice(0, 10),
      reason: r.reason,
      attachments: (r.attachments as string[]) ?? [],
      status: r.status,
      reviewNote: r.reviewNote,
      reviewedByName: r.reviewer?.fullName ?? null,
      reviewedAt: r.reviewedAt,
      createdAt: r.createdAt,
    }));
  }

  /** Hộp thư duyệt đơn của GVCN (chỉ thấy lớp mình chủ nhiệm) hoặc BGH (toàn trường) */
  async getInbox(user: JwtUserPayload, statusFilter?: LeaveStatus) {
    const where: any = { schoolId: user.schoolId };

    if (user.role === Role.TEACHER) {
      const homeroomClasses = await this.prisma.class.findMany({
        where: {
          schoolId: user.schoolId,
          homeroomTeacher: { userId: user.userId },
        },
        select: { id: true },
      });

      const classIds = homeroomClasses.map((c) => c.id);
      if (classIds.length === 0) {
        return { pendingCount: 0, items: [] };
      }

      where.student = {
        classes: { some: { classId: { in: classIds } } },
      };
    }

    const [pendingCount, items] = await Promise.all([
      this.prisma.leaveRequest.count({
        where: { ...where, status: LeaveStatus.PENDING },
      }),
      this.prisma.leaveRequest.findMany({
        where: statusFilter ? { ...where, status: statusFilter } : where,
        include: {
          student: {
            include: {
              classes: { include: { class: { select: { id: true, name: true } } } },
              parents: {
                include: {
                  parent: { select: { id: true, fullName: true, phone: true } },
                },
              },
            },
          },
          reviewer: { select: { fullName: true } },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      }),
    ]);

    return {
      pendingCount,
      items: items.map((r) => ({
        id: r.id,
        studentId: r.student.id,
        studentCode: r.student.studentCode,
        studentName: r.student.fullName,
        className: r.student.classes[0]?.class?.name ?? '',
        parent: r.student.parents[0]
          ? {
              fullName: r.student.parents[0].parent.fullName,
              phone: r.student.parents[0].parent.phone,
              relationship: r.student.parents[0].relationship,
            }
          : null,
        fromDate: r.fromDate.toISOString().slice(0, 10),
        toDate: r.toDate.toISOString().slice(0, 10),
        reason: r.reason,
        attachments: (r.attachments as string[]) ?? [],
        status: r.status,
        reviewNote: r.reviewNote,
        reviewedByName: r.reviewer?.fullName ?? null,
        reviewedAt: r.reviewedAt,
        createdAt: r.createdAt,
      })),
    };
  }

  /** Phê duyệt / Từ chối đơn + tự động đồng bộ Vắng phép vào Điểm danh + ghi AuditLog */
  async review(
    user: JwtUserPayload,
    leaveId: string,
    dto: ReviewLeaveRequestDto,
    ipAddress?: string,
  ) {
    const leave = await this.prisma.leaveRequest.findFirst({
      where: { id: leaveId, schoolId: user.schoolId },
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
            parents: { select: { parentId: true } },
          },
        },
      },
    });

    if (!leave) {
      throw new NotFoundException('Không tìm thấy đơn xin nghỉ học');
    }

    if (leave.status !== LeaveStatus.PENDING) {
      throw new BadRequestException('Đơn xin nghỉ này đã được xử lý trước đó');
    }

    const currentClassEntry = leave.student.classes[0];
    if (user.role === Role.TEACHER) {
      const homeroomUserId = currentClassEntry?.class?.homeroomTeacher?.userId;
      if (homeroomUserId !== user.userId) {
        throw new ForbiddenException('Chỉ Giáo viên chủ nhiệm của lớp mới được duyệt đơn này');
      }
    }

    if (dto.status === LeaveStatus.REJECTED && !dto.reviewNote?.trim()) {
      throw new BadRequestException('Vui lòng nhập lý do khi từ chối đơn xin nghỉ');
    }

    const datesToSync =
      dto.status === LeaveStatus.APPROVED ? this.enumerateDates(leave.fromDate, leave.toDate) : [];

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedLeave = await tx.leaveRequest.update({
        where: { id: leaveId },
        data: {
          status: dto.status,
          reviewedBy: user.userId,
          reviewedAt: new Date(),
          reviewNote: dto.reviewNote?.trim() || null,
        },
      });

      if (dto.status === LeaveStatus.APPROVED && currentClassEntry) {
        for (const d of datesToSync) {
          await tx.attendanceRecord.upsert({
            where: {
              classId_studentId_date: {
                classId: currentClassEntry.classId,
                studentId: leave.studentId,
                date: d,
              },
            },
            update: {
              status: AttendanceStatus.EXCUSED_ABSENCE,
              reason: `Có đơn xin nghỉ đã duyệt: ${leave.reason}`,
              recordedBy: user.userId,
            },
            create: {
              schoolId: user.schoolId,
              classId: currentClassEntry.classId,
              studentId: leave.studentId,
              date: d,
              status: AttendanceStatus.EXCUSED_ABSENCE,
              reason: `Có đơn xin nghỉ đã duyệt: ${leave.reason}`,
              recordedBy: user.userId,
            },
          });
        }
      }

      return updatedLeave;
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: dto.status === LeaveStatus.APPROVED ? 'APPROVE_LEAVE' : 'REJECT_LEAVE',
      entityName: 'LeaveRequest',
      entityId: leaveId,
      oldValue: { status: leave.status },
      newValue: {
        status: dto.status,
        reviewNote: dto.reviewNote ?? null,
        syncedAttendanceDays: datesToSync.length,
      },
      ipAddress,
    });

    const statusText = dto.status === LeaveStatus.APPROVED ? 'Đã phê duyệt' : 'Đã từ chối';
    await this.prisma.notification.create({
      data: {
        schoolId: user.schoolId,
        senderId: user.userId,
        category: 'ATTENDANCE',
        title: `[Đơn xin nghỉ] ${statusText} đơn của ${leave.student.fullName}`,
        content: `Đơn nghỉ từ ${leave.fromDate.toISOString().slice(0, 10)} đến ${leave.toDate.toISOString().slice(0, 10)} đã được ${statusText.toLowerCase()}.${dto.reviewNote ? ` Ghi chú: ${dto.reviewNote}` : ''}`,
      },
    });

    for (const p of leave.student.parents) {
      this.realtimeGateway.emitToUser(p.parentId, 'leave:reviewed', {
        leaveId,
        studentId: leave.studentId,
        studentName: leave.student.fullName,
        status: dto.status,
        reviewNote: dto.reviewNote ?? null,
        syncedAttendanceDays: datesToSync.length,
      });
    }

    return {
      ...updated,
      syncedAttendanceDays: datesToSync.length,
    };
  }
}
