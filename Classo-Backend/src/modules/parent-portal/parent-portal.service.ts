import { ForbiddenException, Injectable } from '@nestjs/common';
import { AttendanceStatus } from '@prisma/client';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { decodeNotificationContent } from '../notifications/notifications.service';

const ASSESSMENT_LABELS: Record<string, string> = {
  ORAL: 'Miệng',
  MINUTE_15: '15 phút',
  MINUTE_45: '45 phút',
  MID_TERM: 'Giữa kỳ',
  FINAL_TERM: 'Cuối kỳ',
};

const ATTENDANCE_LABELS: Record<string, string> = {
  PRESENT: 'Có mặt',
  EXCUSED_ABSENCE: 'Vắng có phép',
  UNEXCUSED_ABSENCE: 'Vắng không phép',
  LATE: 'Đi muộn',
};

@Injectable()
export class ParentPortalService {
  constructor(private readonly prisma: PrismaService) {}

  private startOfUtcDay(d: Date): Date {
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }

  private getWeekRange(weekStartStr?: string): { start: Date; end: Date; label: string } {
    let start: Date;
    if (weekStartStr && /^\d{4}-\d{2}-\d{2}$/.test(weekStartStr)) {
      start = new Date(`${weekStartStr}T00:00:00.000Z`);
    } else {
      const now = new Date();
      const day = now.getUTCDay(); // 0=Sun..6=Sat
      const diffToMonday = day === 0 ? -6 : 1 - day;
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diffToMonday));
    }
    const end = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000 + 86399999);
    const fmt = (dt: Date) =>
      `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${dt.getUTCFullYear()}`;
    return { start, end, label: `${fmt(start)} – ${fmt(end)}` };
  }

  private async resolveParentChildren(user: JwtUserPayload, requestedStudentId?: string) {
    const rels = await this.prisma.parentStudentRelation.findMany({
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
                      include: { user: { select: { id: true, fullName: true, phone: true } } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { student: { fullName: 'asc' } },
    });

    if (requestedStudentId && !rels.some((r) => r.studentId === requestedStudentId)) {
      throw new ForbiddenException('Bạn chỉ có quyền xem dữ liệu của con mình');
    }

    const activeRel = requestedStudentId
      ? rels.find((r) => r.studentId === requestedStudentId)!
      : rels[0] ?? null;

    return { rels, activeRel };
  }

  /**
   * Trang "Hôm nay của con": gom điểm danh, bài tập sắp hết hạn, điểm mới,
   * khoản phí đến hạn, phiếu đồng ý, thông báo cần xác nhận, dặn thuốc & lời nhắn GVCN.
   */
  async getTodaySummary(user: JwtUserPayload, requestedStudentId?: string) {
    const { rels, activeRel } = await this.resolveParentChildren(user, requestedStudentId);

    const childrenList = rels.map((r) => {
      const cls = r.student.classes[0]?.class;
      return {
        studentId: r.student.id,
        studentCode: r.student.studentCode,
        fullName: r.student.fullName,
        relationship: r.relationship,
        classId: cls?.id ?? null,
        className: cls?.name ?? 'Chưa xếp lớp',
        gradeLevel: cls?.gradeLevel ?? null,
        homeroomTeacher: cls?.homeroomTeacher?.user
          ? {
              userId: cls.homeroomTeacher.user.id,
              fullName: cls.homeroomTeacher.user.fullName,
              phone: cls.homeroomTeacher.user.phone,
            }
          : null,
      };
    });

    if (!activeRel) {
      return {
        children: [],
        activeChild: null,
        actionItems: [],
        attendanceToday: null,
        dueHomeworks: [],
        recentGrades: [],
        pendingInvoices: [],
        pendingConsents: [],
        pendingAcknowledgements: [],
        activeMedications: [],
        recentHomeroomMessages: [],
      };
    }

    const student = activeRel.student;
    const activeChild = childrenList.find((c) => c.studentId === student.id)!;
    const classId = activeChild.classId;
    const gradeLevel = activeChild.gradeLevel;

    const now = new Date();
    const todayUtc = this.startOfUtcDay(now);
    const in72h = new Date(now.getTime() + 72 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const [
      todayAtt,
      activeLeaveToday,
      homeworks,
      recentGradesRaw,
      pendingInvoicesRaw,
      openConsentsRaw,
      recentNotifications,
      acks,
      activeMedsRaw,
      chatNotifs,
    ] = await Promise.all([
      this.prisma.attendanceRecord.findFirst({
        where: { schoolId: user.schoolId, studentId: student.id, date: todayUtc },
        include: { recorder: { select: { fullName: true } } },
      }),
      this.prisma.leaveRequest.findFirst({
        where: {
          schoolId: user.schoolId,
          studentId: student.id,
          status: { in: ['PENDING', 'APPROVED'] },
          fromDate: { lte: todayUtc },
          toDate: { gte: todayUtc },
        },
      }),
      classId
        ? this.prisma.homework.findMany({
            where: { schoolId: user.schoolId, classId },
            include: {
              subject: { select: { name: true } },
              completions: { where: { studentId: student.id }, select: { completedAt: true } },
            },
            orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
            take: 12,
          })
        : Promise.resolve([]),
      this.prisma.gradeEntry.findMany({
        where: {
          schoolId: user.schoolId,
          studentId: student.id,
          updatedAt: { gte: fourteenDaysAgo },
        },
        include: {
          subject: { select: { name: true } },
          semester: { select: { name: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 8,
      }),
      this.prisma.tuitionInvoice.findMany({
        where: {
          schoolId: user.schoolId,
          studentId: student.id,
          status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] },
        },
        orderBy: { dueDate: 'asc' },
        take: 5,
      }),
      this.prisma.consentForm.findMany({
        where: {
          schoolId: user.schoolId,
          status: 'OPEN',
          OR: [
            { targetScope: 'ALL_SCHOOL' },
            ...(gradeLevel ? [{ targetScope: 'GRADE', gradeLevel }] : []),
            ...(classId ? [{ targetScope: 'CLASS', classId }] : []),
          ],
        },
        include: {
          responses: { where: { studentId: student.id }, select: { id: true, decision: true, respondedAt: true } },
        },
        orderBy: { deadline: 'asc' },
        take: 10,
      }),
      this.prisma.notification.findMany({
        where: {
          schoolId: user.schoolId,
          category: { notIn: ['FEED_POST', 'CHAT_MESSAGE'] },
        },
        include: { sender: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.prisma.notificationAcknowledgement.findMany({
        where: { schoolId: user.schoolId, userId: user.userId, acknowledgedAt: { not: null } },
        select: { notificationId: true },
      }),
      this.prisma.medicationRequest.findMany({
        where: {
          schoolId: user.schoolId,
          studentId: student.id,
          status: { in: ['PENDING_NURSE', 'APPROVED'] },
          endDate: { gte: todayUtc },
        },
        include: {
          logs: {
            where: { administeredDate: todayUtc },
            orderBy: { administeredAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.notification.findMany({
        where: { schoolId: user.schoolId, category: 'CHAT_MESSAGE' },
        include: { sender: { select: { id: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
    ]);

    const attendanceToday = todayAtt
      ? {
          date: todayAtt.date.toISOString().slice(0, 10),
          status: todayAtt.status,
          statusLabel: ATTENDANCE_LABELS[todayAtt.status] ?? todayAtt.status,
          reason: todayAtt.reason,
          recordedBy: todayAtt.recorder.fullName,
          recordedAt: todayAtt.createdAt.toISOString(),
          needsLeaveRequest:
            todayAtt.status === AttendanceStatus.UNEXCUSED_ABSENCE && !activeLeaveToday,
        }
      : null;

    const dueHomeworks = homeworks
      .filter((hw) => hw.completions.length === 0)
      .map((hw) => {
        const isOverdue = hw.dueDate ? hw.dueDate.getTime() < now.getTime() : false;
        const isDueSoon = hw.dueDate ? hw.dueDate.getTime() <= in72h.getTime() : false;
        return {
          id: hw.id,
          title: hw.title,
          subjectName: hw.subject?.name ?? 'Chung',
          dueDate: hw.dueDate ? hw.dueDate.toISOString() : null,
          isOverdue,
          isDueSoon,
        };
      })
      .slice(0, 6);

    const recentGrades = recentGradesRaw.map((g) => ({
      id: g.id,
      subjectName: g.subject.name,
      semesterName: g.semester.name,
      assessmentType: g.assessmentType,
      assessmentLabel: ASSESSMENT_LABELS[g.assessmentType] ?? g.assessmentType,
      score: g.score !== null ? Number(g.score) : null,
      comment: g.comment,
      updatedAt: g.updatedAt.toISOString(),
    }));

    const pendingInvoices = pendingInvoicesRaw.map((inv) => ({
      id: inv.id,
      invoiceCode: inv.invoiceCode,
      title: inv.title,
      totalAmount: inv.totalAmount,
      paidAmount: inv.paidAmount,
      remainingAmount: Math.max(0, inv.totalAmount - inv.paidAmount),
      dueDate: inv.dueDate.toISOString().slice(0, 10),
      status: inv.status,
    }));

    const pendingConsents = openConsentsRaw
      .filter((f) => f.responses.length === 0)
      .map((f) => ({
        id: f.id,
        title: f.title,
        category: f.category,
        deadline: f.deadline.toISOString(),
        isOverdue: f.deadline.getTime() < now.getTime(),
      }));

    const ackedSet = new Set(acks.map((a) => a.notificationId));
    const pendingAcknowledgements = recentNotifications
      .map((n) => {
        const decoded = decodeNotificationContent(n.content);
        const meta: any = decoded.metadata;
        return {
          id: n.id,
          title: n.title,
          content: decoded.content,
          senderName: n.sender.fullName,
          priority: meta.priority ?? 'NORMAL',
          requireAcknowledge: Boolean(meta.requireAcknowledge),
          targetScope: meta.targetScope,
          targetClassId: meta.targetClassId,
          targetGrade: meta.targetGrade,
          targetUserId: meta.targetUserId,
          createdAt: n.createdAt.toISOString(),
        };
      })
      .filter((n) => {
        if (!n.requireAcknowledge || ackedSet.has(n.id)) return false;
        if (n.targetScope === 'ALL_SCHOOL') return true;
        if (n.targetScope === 'GRADE' && gradeLevel && n.targetGrade === gradeLevel) return true;
        if (n.targetScope === 'CLASS' && classId && n.targetClassId === classId) return true;
        if (n.targetScope === 'USER' && n.targetUserId === user.userId) return true;
        return false;
      })
      .slice(0, 5);

    const activeMedications = activeMedsRaw.map((m) => ({
      id: m.id,
      medicineName: m.medicineName,
      dosage: m.dosage,
      status: m.status,
      startDate: m.startDate.toISOString().slice(0, 10),
      endDate: m.endDate.toISOString().slice(0, 10),
      givenTodayCount: m.logs.filter((l) => l.status === 'GIVEN').length,
      scheduleCount: Array.isArray(m.scheduleTimes) ? m.scheduleTimes.length : 0,
    }));

    // Extract recent messages from Homeroom Teacher or Class room
    const hrUserId = activeChild.homeroomTeacher?.userId;
    const expectedDmKey = hrUserId
      ? `dm:${[user.userId, hrUserId].sort().join('_')}`
      : null;
    const expectedClassKey = classId ? `class:${classId}` : null;

    const recentHomeroomMessages: Array<{
      id: string;
      roomKey: string;
      senderName: string;
      text: string;
      createdAt: string;
    }> = [];

    for (const msg of chatNotifs) {
      if (recentHomeroomMessages.length >= 4) break;
      try {
        const parsed = JSON.parse(msg.content) as { roomKey?: string; text?: string };
        const rk = parsed.roomKey || msg.title;
        if (rk === expectedDmKey || rk === expectedClassKey) {
          recentHomeroomMessages.push({
            id: msg.id,
            roomKey: rk,
            senderName: msg.sender.fullName,
            text: parsed.text || '',
            createdAt: msg.createdAt.toISOString(),
          });
        }
      } catch {
        // skip malformed
      }
    }

    // Build unified prioritized "Việc cần làm" (Action Items)
    const actionItems: Array<{
      id: string;
      type: 'ATTENDANCE_ALERT' | 'ACK_NOTIFICATION' | 'CONSENT' | 'TUITION' | 'HOMEWORK' | 'MEDICATION';
      severity: 'HIGH' | 'MEDIUM' | 'INFO';
      title: string;
      subtitle: string;
      href: string;
      ctaLabel: string;
      targetId?: string;
    }> = [];

    if (attendanceToday?.needsLeaveRequest) {
      actionItems.push({
        id: `att-${student.id}`,
        type: 'ATTENDANCE_ALERT',
        severity: 'HIGH',
        title: `${student.fullName} vắng không phép hôm nay`,
        subtitle: 'Chưa có đơn xin nghỉ học được gửi cho ngày hôm nay.',
        href: '/parent/leave-requests',
        ctaLabel: 'Gửi đơn xin phép ngay',
      });
    }

    for (const ack of pendingAcknowledgements) {
      actionItems.push({
        id: `ack-${ack.id}`,
        type: 'ACK_NOTIFICATION',
        severity: ack.priority === 'URGENT' ? 'HIGH' : 'MEDIUM',
        title: `Xác nhận thông báo: ${ack.title}`,
        subtitle: `Gửi bởi ${ack.senderName} — Nhà trường yêu cầu xác nhận đã đọc.`,
        href: '/parent/notifications',
        ctaLabel: 'Đọc & Xác nhận',
        targetId: ack.id,
      });
    }

    for (const c of pendingConsents) {
      actionItems.push({
        id: `consent-${c.id}`,
        type: 'CONSENT',
        severity: c.isOverdue ? 'HIGH' : 'MEDIUM',
        title: `Phiếu đồng ý: ${c.title}`,
        subtitle: `Hạn phản hồi: ${new Date(c.deadline).toLocaleDateString('vi-VN')}`,
        href: '/parent/consents',
        ctaLabel: 'Phản hồi phiếu',
        targetId: c.id,
      });
    }

    for (const inv of pendingInvoices) {
      actionItems.push({
        id: `inv-${inv.id}`,
        type: 'TUITION',
        severity: inv.status === 'OVERDUE' ? 'HIGH' : 'MEDIUM',
        title: `Khoản thu: ${inv.title}`,
        subtitle: `Còn lại ${inv.remainingAmount.toLocaleString('vi-VN')}đ · Hạn ${inv.dueDate}`,
        href: '/parent/tuition',
        ctaLabel: 'Xem mã VietQR',
        targetId: inv.id,
      });
    }

    const urgentHws = dueHomeworks.filter((h) => h.isOverdue || h.isDueSoon);
    if (urgentHws.length > 0) {
      actionItems.push({
        id: `hw-summary-${student.id}`,
        type: 'HOMEWORK',
        severity: urgentHws.some((h) => h.isOverdue) ? 'MEDIUM' : 'INFO',
        title: `${urgentHws.length} bài tập sắp/quá hạn chưa hoàn thành`,
        subtitle: urgentHws.map((h) => `${h.subjectName}: ${h.title}`).slice(0, 2).join(' · '),
        href: '/parent/weekly-digest',
        ctaLabel: 'Xem chi tiết',
      });
    }

    return {
      date: todayUtc.toISOString().slice(0, 10),
      children: childrenList,
      activeChild,
      actionItems,
      attendanceToday,
      dueHomeworks,
      recentGrades,
      pendingInvoices,
      pendingConsents,
      pendingAcknowledgements,
      activeMedications,
      recentHomeroomMessages,
    };
  }

  /**
   * Tóm tắt tuần theo mẫu chuẩn (không dùng AI):
   * Chuyên cần tuần, Điểm mới, Bài tập về nhà, Lịch thi sắp tới và Nhận xét GV.
   */
  async getWeeklyDigest(
    user: JwtUserPayload,
    requestedStudentId?: string,
    weekStartStr?: string,
  ) {
    const { activeRel } = await this.resolveParentChildren(user, requestedStudentId);
    const range = this.getWeekRange(weekStartStr);

    if (!activeRel) {
      return {
        weekLabel: range.label,
        weekStart: range.start.toISOString().slice(0, 10),
        weekEnd: range.end.toISOString().slice(0, 10),
        student: null,
        attendance: { total: 0, present: 0, excused: 0, unexcused: 0, late: 0, ratePercent: 100 },
        grades: [],
        homeworks: { total: 0, completed: 0, pending: 0, items: [] },
        upcomingExams: [],
        teacherComments: [],
        templateSummary: 'Chưa có học sinh liên kết với tài khoản phụ huynh.',
      };
    }

    const student = activeRel.student;
    const cls = student.classes[0]?.class;
    const next7Days = new Date(range.end.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [attRows, gradeRows, hwRows, examRows] = await Promise.all([
      this.prisma.attendanceRecord.findMany({
        where: {
          schoolId: user.schoolId,
          studentId: student.id,
          date: { gte: range.start, lte: range.end },
        },
        orderBy: { date: 'asc' },
      }),
      this.prisma.gradeEntry.findMany({
        where: {
          schoolId: user.schoolId,
          studentId: student.id,
          updatedAt: { gte: range.start, lte: range.end },
        },
        include: {
          subject: { select: { name: true } },
          enterer: { select: { fullName: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      cls
        ? this.prisma.homework.findMany({
            where: {
              schoolId: user.schoolId,
              classId: cls.id,
              OR: [
                { createdAt: { gte: range.start, lte: range.end } },
                { dueDate: { gte: range.start, lte: range.end } },
              ],
            },
            include: {
              subject: { select: { name: true } },
              completions: { where: { studentId: student.id }, select: { completedAt: true } },
            },
            orderBy: { dueDate: 'asc' },
          })
        : Promise.resolve([]),
      cls
        ? this.prisma.examSchedule.findMany({
            where: {
              schoolId: user.schoolId,
              examDate: { gte: range.start, lte: next7Days },
              OR: [{ classId: cls.id }, { gradeLevel: cls.gradeLevel }],
            },
            include: { subject: { select: { name: true } } },
            orderBy: { examDate: 'asc' },
            take: 6,
          })
        : Promise.resolve([]),
    ]);

    const present = attRows.filter((a) => a.status === AttendanceStatus.PRESENT).length;
    const excused = attRows.filter((a) => a.status === AttendanceStatus.EXCUSED_ABSENCE).length;
    const unexcused = attRows.filter((a) => a.status === AttendanceStatus.UNEXCUSED_ABSENCE).length;
    const late = attRows.filter((a) => a.status === AttendanceStatus.LATE).length;
    const totalAtt = attRows.length;
    const ratePercent = totalAtt > 0 ? Math.round(((present + late) / totalAtt) * 100) : 100;

    const grades = gradeRows.map((g) => ({
      id: g.id,
      subjectName: g.subject.name,
      assessmentLabel: ASSESSMENT_LABELS[g.assessmentType] ?? g.assessmentType,
      score: g.score !== null ? Number(g.score) : null,
      comment: g.comment,
      teacherName: g.enterer.fullName,
      updatedAt: g.updatedAt.toISOString(),
    }));

    const hwItems = hwRows.map((h) => ({
      id: h.id,
      title: h.title,
      subjectName: h.subject?.name ?? 'Chung',
      dueDate: h.dueDate ? h.dueDate.toISOString() : null,
      completed: h.completions.length > 0,
    }));
    const hwCompleted = hwItems.filter((h) => h.completed).length;

    const teacherComments = [
      ...grades
        .filter((g) => g.comment && g.comment.trim().length > 0)
        .map((g) => ({
          source: `Môn ${g.subjectName} (${g.teacherName})`,
          text: g.comment!.trim(),
        })),
      ...attRows
        .filter((a) => a.reason && a.reason.trim().length > 0)
        .map((a) => ({
          source: `Điểm danh ngày ${a.date.toISOString().slice(0, 10)}`,
          text: a.reason!.trim(),
        })),
    ];

    const avgNewScore =
      grades.filter((g) => g.score !== null).length > 0
        ? (
            grades.filter((g) => g.score !== null).reduce((s, g) => s + (g.score ?? 0), 0) /
            grades.filter((g) => g.score !== null).length
          ).toFixed(2)
        : null;

    const lines = [
      `BẢN TÓM TẮT TUẦN (${range.label}) — Học sinh: ${student.fullName} (Lớp ${cls?.name ?? '—'})`,
      `• Chuyên cần: ${totalAtt > 0 ? `Có mặt ${present}/${totalAtt} buổi (tỷ lệ ${ratePercent}%), đi muộn ${late}, vắng có phép ${excused}, vắng không phép ${unexcused}.` : 'Chưa phát sinh buổi điểm danh trong tuần.'}`,
      `• Điểm số mới: ${grades.length > 0 ? `${grades.length} đầu điểm mới${avgNewScore ? ` (TB các điểm mới: ${avgNewScore})` : ''}.` : 'Chưa có đầu điểm mới trong tuần.'}`,
      `• Bài tập về nhà: Hoàn thành ${hwCompleted}/${hwItems.length} bài tập trong tuần.`,
      `• Lịch kiểm tra sắp tới: ${examRows.length > 0 ? `${examRows.length} lịch thi/kiểm tra trong 7 ngày tới.` : 'Chưa có lịch thi trong 7 ngày tới.'}`,
    ];

    return {
      weekLabel: range.label,
      weekStart: range.start.toISOString().slice(0, 10),
      weekEnd: range.end.toISOString().slice(0, 10),
      student: {
        id: student.id,
        fullName: student.fullName,
        studentCode: student.studentCode,
        className: cls?.name ?? 'Chưa xếp lớp',
      },
      attendance: {
        total: totalAtt,
        present,
        excused,
        unexcused,
        late,
        ratePercent,
        records: attRows.map((a) => ({
          date: a.date.toISOString().slice(0, 10),
          status: a.status,
          statusLabel: ATTENDANCE_LABELS[a.status] ?? a.status,
          reason: a.reason,
        })),
      },
      grades,
      homeworks: {
        total: hwItems.length,
        completed: hwCompleted,
        pending: hwItems.length - hwCompleted,
        items: hwItems,
      },
      upcomingExams: examRows.map((e) => ({
        id: e.id,
        title: e.title,
        subjectName: e.subject?.name ?? 'Chung',
        examDate: e.examDate.toISOString().slice(0, 10),
        timeSlot: e.timeSlot,
        room: e.room,
      })),
      teacherComments,
      templateSummary: lines.join('\n'),
    };
  }
}
