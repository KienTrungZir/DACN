import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { AttendanceStatus, LeaveStatus, Role } from '@prisma/client';
import { Queue } from 'bullmq';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';

export const ATTENDANCE_ALERT_QUEUE = 'attendance-alert';

export interface AttendanceAlertJobData {
  schoolId: string;
  classId: string;
  className: string;
  date: string;
  senderId: string;
  alerts: Array<{
    studentId: string;
    studentName: string;
    status: AttendanceStatus;
    reason: string | null;
    parentIds: string[];
  }>;
}

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: 'Có mặt',
  EXCUSED_ABSENCE: 'Vắng có phép',
  UNEXCUSED_ABSENCE: 'Vắng không phép',
  LATE: 'Đi muộn',
};

@Injectable()
export class AttendanceService {
  private readonly logger = new Logger(AttendanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtimeGateway: RealtimeGateway,
    @InjectQueue(ATTENDANCE_ALERT_QUEUE) private readonly alertQueue: Queue,
  ) {}

  private normalizeDate(dateStr?: string): Date {
    const target = dateStr ? dateStr.slice(0, 10) : new Date().toISOString().slice(0, 10);
    return new Date(`${target}T00:00:00.000Z`);
  }

  /** Kiểm tra giáo viên có quyền điểm danh lớp này (GVCN hoặc GV Bộ môn) */
  private async verifyClassAccess(user: JwtUserPayload, classId: string) {
    const classItem = await this.prisma.class.findFirst({
      where: { id: classId, schoolId: user.schoolId },
      include: {
        homeroomTeacher: { select: { userId: true } },
        assignments: {
          include: { teacher: { select: { userId: true } } },
        },
      },
    });

    if (!classItem) {
      throw new NotFoundException('Không tìm thấy lớp học trong trường');
    }

    if (user.role === Role.TEACHER) {
      const isHomeroom = classItem.homeroomTeacher?.userId === user.userId;
      const isAssigned = classItem.assignments.some((a) => a.teacher.userId === user.userId);
      if (!isHomeroom && !isAssigned) {
        throw new ForbiddenException('Bạn không phụ trách giảng dạy hoặc chủ nhiệm lớp này');
      }
    }

    return classItem;
  }

  /** Lấy danh sách điểm danh theo lớp và ngày (tự động merge đơn xin nghỉ đã duyệt) */
  async getClassAttendance(user: JwtUserPayload, classId: string, dateStr?: string) {
    const classItem = await this.verifyClassAccess(user, classId);
    const targetDate = this.normalizeDate(dateStr);

    const [roster, existingRecords, approvedLeaves] = await Promise.all([
      this.prisma.classStudent.findMany({
        where: { classId, class: { schoolId: user.schoolId } },
        include: {
          student: {
            include: {
              parents: {
                include: {
                  parent: { select: { id: true, fullName: true, phone: true } },
                },
              },
            },
          },
        },
        orderBy: [{ rollNumber: 'asc' }, { student: { fullName: 'asc' } }],
      }),
      this.prisma.attendanceRecord.findMany({
        where: { schoolId: user.schoolId, classId, date: targetDate },
      }),
      this.prisma.leaveRequest.findMany({
        where: {
          schoolId: user.schoolId,
          status: LeaveStatus.APPROVED,
          fromDate: { lte: targetDate },
          toDate: { gte: targetDate },
        },
      }),
    ]);

    const recordMap = new Map(existingRecords.map((r) => [r.studentId, r]));
    const leaveMap = new Map(approvedLeaves.map((l) => [l.studentId, l]));

    const items = roster.map((entry) => {
      const rec = recordMap.get(entry.studentId);
      const leave = leaveMap.get(entry.studentId);
      const defaultStatus = leave ? AttendanceStatus.EXCUSED_ABSENCE : AttendanceStatus.PRESENT;

      return {
        studentId: entry.studentId,
        studentCode: entry.student.studentCode,
        fullName: entry.student.fullName,
        rollNumber: entry.rollNumber,
        status: rec?.status ?? defaultStatus,
        reason: rec?.reason ?? (leave ? `Có đơn xin nghỉ: ${leave.reason}` : null),
        hasSavedRecord: Boolean(rec),
        hasApprovedLeave: Boolean(leave),
        recordedAt: rec?.createdAt ?? null,
        parents: entry.student.parents.map((p) => ({
          id: p.parent.id,
          fullName: p.parent.fullName,
          phone: p.parent.phone,
          relationship: p.relationship,
        })),
      };
    });

    const summary = {
      total: items.length,
      present: items.filter((i) => i.status === AttendanceStatus.PRESENT).length,
      excused: items.filter((i) => i.status === AttendanceStatus.EXCUSED_ABSENCE).length,
      unexcused: items.filter((i) => i.status === AttendanceStatus.UNEXCUSED_ABSENCE).length,
      late: items.filter((i) => i.status === AttendanceStatus.LATE).length,
    };

    return {
      class: { id: classItem.id, name: classItem.name, gradeLevel: classItem.gradeLevel },
      date: targetDate.toISOString().slice(0, 10),
      summary,
      students: items,
    };
  }

  /** Lưu điểm danh hàng loạt 1-chạm và phát cảnh báo tức thì tới Phụ huynh */
  async submitBulkAttendance(user: JwtUserPayload, classId: string, dto: BulkAttendanceDto) {
    const classItem = await this.verifyClassAccess(user, classId);
    const targetDate = this.normalizeDate(dto.date);
    const dateIso = targetDate.toISOString().slice(0, 10);

    const roster = await this.prisma.classStudent.findMany({
      where: { classId, class: { schoolId: user.schoolId } },
      include: {
        student: {
          include: {
            parents: { select: { parentId: true } },
          },
        },
      },
    });
    const studentMap = new Map(roster.map((r) => [r.studentId, r.student]));

    for (const item of dto.records) {
      if (!studentMap.has(item.studentId)) {
        throw new BadRequestException(`Học sinh ${item.studentId} không thuộc lớp ${classItem.name}`);
      }
    }

    await this.prisma.$transaction(
      dto.records.map((item) =>
        this.prisma.attendanceRecord.upsert({
          where: {
            classId_studentId_date: {
              classId,
              studentId: item.studentId,
              date: targetDate,
            },
          },
          update: {
            status: item.status,
            reason: item.reason || null,
            recordedBy: user.userId,
          },
          create: {
            schoolId: user.schoolId,
            classId,
            studentId: item.studentId,
            date: targetDate,
            status: item.status,
            reason: item.reason || null,
            recordedBy: user.userId,
          },
        }),
      ),
    );

    const alerts = dto.records
      .filter((r) => r.status !== AttendanceStatus.PRESENT)
      .map((r) => {
        const stu = studentMap.get(r.studentId)!;
        return {
          studentId: r.studentId,
          studentName: stu.fullName,
          status: r.status,
          reason: r.reason || null,
          parentIds: stu.parents.map((p) => p.parentId),
        };
      });

    if (alerts.length > 0) {
      const payload: AttendanceAlertJobData = {
        schoolId: user.schoolId,
        classId,
        className: classItem.name,
        date: dateIso,
        senderId: user.userId,
        alerts,
      };

      await this.dispatchAttendanceAlerts(payload);
    }

    return {
      date: dateIso,
      className: classItem.name,
      savedCount: dto.records.length,
      alertedParentsCount: alerts.reduce((acc, a) => acc + a.parentIds.length, 0),
    };
  }

  /** Đẩy job thông báo sang BullMQ (fallback trực tiếp nếu Redis chưa chạy) + WebSocket realtime */
  async dispatchAttendanceAlerts(payload: AttendanceAlertJobData) {
    // Luôn phát WebSocket ngay lập tức để UI cập nhật <100ms
    for (const alert of payload.alerts) {
      const eventBody = {
        type: 'ATTENDANCE_ALERT',
        classId: payload.classId,
        className: payload.className,
        date: payload.date,
        studentId: alert.studentId,
        studentName: alert.studentName,
        status: alert.status,
        statusLabel: STATUS_LABELS[alert.status],
        reason: alert.reason,
        timestamp: new Date().toISOString(),
      };

      for (const parentId of alert.parentIds) {
        this.realtimeGateway.emitToUser(parentId, 'attendance:alert', eventBody);
      }
    }

    try {
      await this.alertQueue.add('send-attendance-alerts', payload, {
        removeOnComplete: { age: 3600 },
        removeOnFail: { age: 3600 },
      });
    } catch (err) {
      this.logger.warn(`Redis BullMQ unavailable, persisting attendance notifications directly: ${(err as Error).message}`);
      await this.persistAttendanceNotifications(payload);
    }
  }

  async persistAttendanceNotifications(payload: AttendanceAlertJobData) {
    if (payload.alerts.length === 0) return;

    await this.prisma.notification.createMany({
      data: payload.alerts.map((alert) => ({
        schoolId: payload.schoolId,
        senderId: payload.senderId,
        category: 'ATTENDANCE',
        title: `[Điểm danh ${payload.className}] ${alert.studentName}: ${STATUS_LABELS[alert.status]}`,
        content: `Ngày ${payload.date}: Học sinh ${alert.studentName} được ghi nhận trạng thái "${STATUS_LABELS[alert.status]}"${alert.reason ? ` (${alert.reason})` : ''}.`,
      })),
    });
  }

  /** Thống kê chuyên cần cho BGH & GVCN */
  async getStats(schoolId: string, classId?: string, fromDate?: string, toDate?: string) {
    const where: any = { schoolId };
    if (classId) where.classId = classId;
    if (fromDate || toDate) {
      where.date = {
        ...(fromDate ? { gte: this.normalizeDate(fromDate) } : {}),
        ...(toDate ? { lte: this.normalizeDate(toDate) } : {}),
      };
    }

    const records = await this.prisma.attendanceRecord.findMany({
      where,
      select: { status: true, date: true },
    });

    const total = records.length;
    const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const excused = records.filter((r) => r.status === AttendanceStatus.EXCUSED_ABSENCE).length;
    const unexcused = records.filter((r) => r.status === AttendanceStatus.UNEXCUSED_ABSENCE).length;
    const late = records.filter((r) => r.status === AttendanceStatus.LATE).length;

    return {
      totalRecords: total,
      present,
      excused,
      unexcused,
      late,
      attendanceRate: total > 0 ? Math.round(((present + late) / total) * 1000) / 10 : 100,
    };
  }

  /** Phụ huynh xem trạng thái chuyên cần của con mình (Nghị định 13/2023/NĐ-CP) */
  async getMyChildrenAttendance(user: JwtUserPayload, dateStr?: string) {
    const targetDate = this.normalizeDate(dateStr);

    const relations = await this.prisma.parentStudentRelation.findMany({
      where: {
        parentId: user.userId,
        student: { schoolId: user.schoolId },
      },
      include: {
        student: {
          include: {
            classes: {
              include: {
                class: {
                  include: {
                    homeroomTeacher: {
                      include: { user: { select: { fullName: true, phone: true } } },
                    },
                  },
                },
              },
            },
            attendances: {
              orderBy: { date: 'desc' },
              take: 14,
              include: {
                recorder: { select: { fullName: true } },
              },
            },
          },
        },
      },
    });

    return relations.map((rel) => {
      const stu = rel.student;
      const currentClass = stu.classes[0]?.class ?? null;
      const todayRec = stu.attendances.find(
        (a) => a.date.toISOString().slice(0, 10) === targetDate.toISOString().slice(0, 10),
      );

      return {
        studentId: stu.id,
        studentCode: stu.studentCode,
        fullName: stu.fullName,
        relationship: rel.relationship,
        className: currentClass?.name ?? 'Chưa xếp lớp',
        homeroomTeacher: currentClass?.homeroomTeacher?.user ?? null,
        today: todayRec
          ? {
              date: todayRec.date.toISOString().slice(0, 10),
              status: todayRec.status,
              statusLabel: STATUS_LABELS[todayRec.status],
              reason: todayRec.reason,
              recordedBy: todayRec.recorder.fullName,
              recordedAt: todayRec.createdAt,
            }
          : null,
        history: stu.attendances.map((a) => ({
          id: a.id,
          date: a.date.toISOString().slice(0, 10),
          status: a.status,
          statusLabel: STATUS_LABELS[a.status],
          reason: a.reason,
          recordedBy: a.recorder.fullName,
        })),
      };
    });
  }

  /** Học sinh xem chuyên cần cá nhân */
  async getMyAttendance(user: JwtUserPayload) {
    const student = await this.prisma.student.findFirst({
      where: { userId: user.userId, schoolId: user.schoolId },
      include: {
        attendances: {
          orderBy: { date: 'desc' },
          take: 30,
          include: { recorder: { select: { fullName: true } } },
        },
      },
    });

    if (!student) {
      throw new NotFoundException('Không tìm thấy hồ sơ học sinh');
    }

    return student.attendances.map((a) => ({
      id: a.id,
      date: a.date.toISOString().slice(0, 10),
      status: a.status,
      statusLabel: STATUS_LABELS[a.status],
      reason: a.reason,
      recordedBy: a.recorder.fullName,
    }));
  }
}
