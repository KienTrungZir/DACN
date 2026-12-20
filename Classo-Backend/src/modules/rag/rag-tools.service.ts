import { Injectable, Logger, Optional } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { SchoolsService } from '../academic/services/schools.service';
import { AttendanceService } from '../attendance/attendance.service';
import { AuditService } from '../audit/audit.service';
import { GradesService } from '../grades/grades.service';
import { LearningService } from '../learning/learning.service';
import { LeaveRequestsService } from '../leave-requests/leave-requests.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TimetableService } from '../timetable/timetable.service';

export interface RagToolOutput {
  toolName: string;
  label: string;
  summaryText: string;
}

/**
 * Role-Scoped Hybrid Tool Calling Service
 *
 * Nguyên tắc bảo mật tuyệt đối:
 * - KHÔNG viết câu query SQL riêng vượt quyền.
 * - MỌI tool đều gọi lại trực tiếp các NestJS Service hiện có với đúng `JwtUserPayload`
 *   của người dùng đang đăng nhập (tự động ràng buộc `schoolId`, `ParentStudentRelation`, `studentId`).
 */
@Injectable()
export class RagToolsService {
  private readonly logger = new Logger(RagToolsService.name);

  constructor(
    private readonly gradesService: GradesService,
    private readonly attendanceService: AttendanceService,
    private readonly leaveRequestsService: LeaveRequestsService,
    private readonly learningService: LearningService,
    private readonly timetableService: TimetableService,
    private readonly notificationsService: NotificationsService,
    private readonly schoolsService: SchoolsService,
    private readonly auditService: AuditService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  private normalizeAscii(input: string): string {
    return input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  /**
   * Xác định các tool dữ liệu có cấu trúc cần gọi dựa trên câu hỏi (có dấu hoặc không dấu) & vai trò JWT.
   */
  async executeRelevantTools(
    user: JwtUserPayload,
    question: string,
  ): Promise<RagToolOutput[]> {
    const q = this.normalizeAscii(question);
    const outputs: RagToolOutput[] = [];

    const wantsGrades =
      /diem|hoc luc|tut|mon nao|xep loai|trung binh|gpa|bang diem|ket qua|nhan xet|hoc tap|cai thien|hoan thanh|xuat sac|khen thuong/.test(q);
    const wantsAttendance =
      /vang|nghi|diem danh|chuyen can|di muon|co mat|buoi|don nghi|cho duyet|phe duyet|di hoc/.test(q);
    const wantsHomeworkOrExam =
      /bai tap|btvn|lich thi|phong thi|thi cu|han nop|on thi|kiem tra|ktdk|phieu|dinh ky/.test(q);
    const wantsTimetable =
      /thoi khoa bieu|tkb|tiet hoc|hom nay hoc|lich hoc|lich day/.test(q);
    const wantsDigest =
      /bo lo|tom tat|hom nay co gi|moi nhat|chua doc|tong hop|tinh hinh/.test(q);
    const wantsAudit =
      /audit|nhat ky|ai sua|chinh sua diem|xuat excel|kiem toan/.test(q);
    const wantsCamera =
      /camera|an ninh|xo xat|danh nhau|te nga|canh bao|giam sat|yolo|san choi/.test(q);
    const wantsSchoolStats =
      /toan truong|thong ke|lop nao|ty le|si so|bao nhieu hoc sinh|bao nhieu lop|bao nhieu giao vien|phan cong|gvcn|chu nhiem/.test(q);
    const wantsTeacherClass =
      /lop|si so|hoc sinh|chu nhiem|phu trach|phan cong|danh sach|nhan xet/.test(q);

    if (user.role === Role.PARENT) {
      if (wantsGrades || wantsDigest) {
        await this.safePush(outputs, () => this.getParentChildGrades(user));
      }
      if (wantsAttendance || wantsDigest) {
        await this.safePush(outputs, () => this.getParentChildAttendance(user));
      }
      if (wantsHomeworkOrExam || wantsDigest) {
        await this.safePush(outputs, () => this.getLearningSummary(user));
      }
      if (wantsTimetable) {
        await this.safePush(outputs, () => this.getMyTimetableSummary(user));
      }
      if (wantsDigest) {
        await this.safePush(outputs, () => this.getUnreadNotificationsSummary(user));
      }
    } else if (user.role === Role.STUDENT) {
      if (wantsGrades || wantsDigest) {
        await this.safePush(outputs, () => this.getStudentOwnGrades(user));
      }
      if (wantsAttendance || wantsDigest) {
        await this.safePush(outputs, () => this.getStudentOwnAttendance(user));
      }
      if (wantsHomeworkOrExam || wantsDigest) {
        await this.safePush(outputs, () => this.getLearningSummary(user));
      }
      if (wantsTimetable || wantsDigest) {
        await this.safePush(outputs, () => this.getMyTimetableSummary(user));
      }
      if (wantsDigest) {
        await this.safePush(outputs, () => this.getUnreadNotificationsSummary(user));
      }
    } else if (user.role === Role.TEACHER) {
      if (wantsTeacherClass || wantsGrades || wantsAttendance || wantsDigest) {
        await this.safePush(outputs, () => this.getTeacherClassesOverview(user));
      }
      if (wantsAttendance || wantsDigest) {
        await this.safePush(outputs, () => this.getTeacherLeaveInbox(user));
      }
      if (wantsTimetable || wantsDigest) {
        await this.safePush(outputs, () => this.getMyTimetableSummary(user));
      }
      if (wantsHomeworkOrExam) {
        await this.safePush(outputs, () => this.getLearningSummary(user));
      }
      if (wantsDigest) {
        await this.safePush(outputs, () => this.getUnreadNotificationsSummary(user));
      }
    } else if (user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN) {
      if (wantsSchoolStats || wantsAttendance || wantsDigest) {
        await this.safePush(outputs, () => this.getAdminSchoolOverview(user));
        await this.safePush(outputs, () => this.getAdminStaffAndClassesSummary(user));
      }
      if (wantsGrades || wantsSchoolStats) {
        await this.safePush(outputs, () => this.getAdminGradeAnalytics(user));
      }
      if (wantsAttendance) {
        await this.safePush(outputs, () => this.getTeacherLeaveInbox(user));
      }
      if (wantsAudit) {
        await this.safePush(outputs, () => this.getAdminAuditSummary(user));
      }
      if (wantsCamera) {
        await this.safePush(outputs, () => this.getAdminCameraSecuritySummary(user));
      }
    }

    return outputs;
  }

  /**
   * Tổng hợp nhanh "Hôm nay bạn bỏ lỡ gì?" cho Phụ huynh / Học sinh (hiển thị card trực tiếp).
   */
  async buildDailyDigest(user: JwtUserPayload) {
    const [inboxRes, homeworks, exams] = await Promise.all([
      this.notificationsService
        .getInbox({ userId: user.userId, schoolId: user.schoolId, role: user.role as Role }, { limit: 5 })
        .catch(() => ({ items: [], unreadCount: 0 })),
      this.learningService
        .listHomeworks({ userId: user.userId, schoolId: user.schoolId, role: user.role })
        .catch(() => []),
      this.learningService
        .listExams({ userId: user.userId, schoolId: user.schoolId, role: user.role })
        .catch(() => []),
    ]);

    const pendingHomeworks = homeworks.filter((h) => !h.done);
    const upcomingExams = exams.slice(0, 3);

    let attendanceSummary = 'Chưa có lượt điểm danh hôm nay';
    if (user.role === Role.PARENT) {
      const childrenAtt = await this.attendanceService
        .getMyChildrenAttendance(user)
        .catch(() => []);
      if (childrenAtt.length > 0) {
        attendanceSummary = childrenAtt
          .map((c: any) =>
            c.today
              ? `${c.fullName} (${c.className}): ${c.today.statusLabel}`
              : `${c.fullName} (${c.className}): Chưa điểm danh`,
          )
          .join(' · ');
      }
    } else if (user.role === Role.STUDENT) {
      const records = await this.attendanceService.getMyAttendance(user).catch(() => []);
      if (records.length > 0) {
        attendanceSummary = `Gần nhất (${records[0].date}): ${records[0].statusLabel}`;
      }
    }

    return {
      unreadNotifications: inboxRes.unreadCount ?? 0,
      latestNotifications: (inboxRes.items ?? []).slice(0, 3).map((n: any) => ({
        id: n.id,
        title: n.title,
        isRead: n.isRead,
        createdAt: n.createdAt,
      })),
      pendingHomeworkCount: pendingHomeworks.length,
      pendingHomeworks: pendingHomeworks.slice(0, 3).map((h) => ({
        id: h.id,
        title: h.title,
        subjectName: h.subject?.name ?? 'Môn học',
        dueDate: h.dueDate,
      })),
      upcomingExamCount: upcomingExams.length,
      upcomingExams: upcomingExams.map((e) => ({
        id: e.id,
        title: e.title,
        examDate: e.examDate,
        room: e.room,
      })),
      attendanceSummary,
    };
  }

  private async safePush(
    list: RagToolOutput[],
    fn: () => Promise<RagToolOutput | null>,
  ) {
    try {
      const item = await fn();
      if (item) list.push(item);
    } catch (err) {
      this.logger.warn(`RAG tool execution skipped: ${(err as Error).message}`);
    }
  }

  private async getParentChildGrades(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const children = await this.gradesService.getMyChildrenGrades(user);
    if (!children || children.length === 0) return null;

    const lines: string[] = [];
    for (const child of children) {
      const subjects = child.subjects ?? [];
      const scored = subjects.filter((s) => typeof s.average === 'number' && s.average > 0);
      const overallAvg =
        scored.length > 0
          ? Math.round((scored.reduce((acc, s) => acc + (s.average ?? 0), 0) / scored.length) * 10) / 10
          : null;
      const overallRank =
        overallAvg === null
          ? 'Chưa xếp loại'
          : overallAvg >= 8
            ? 'Giỏi'
            : overallAvg >= 6.5
              ? 'Khá'
              : overallAvg >= 5
                ? 'Trung bình'
                : 'Yếu';
      const sorted = [...scored].sort((a, b) => (a.average ?? 0) - (b.average ?? 0));
      const lowest = sorted[0];
      const highest = sorted[sorted.length - 1];

      lines.push(
        `Học sinh: ${child.fullName} (Lớp ${child.className}) — ĐTB chung: ${overallAvg ?? 'Chưa có'} (${overallRank})`,
      );
      for (const s of subjects) {
        lines.push(
          `  • ${s.subjectName}: ĐTB ${s.average ?? '—'} (${s.rank}) | Miệng: ${s.scores.ORAL ?? '—'}, 15p: ${s.scores.MINUTE_15 ?? '—'}, 45p: ${s.scores.MINUTE_45 ?? '—'}, GK: ${s.scores.MID_TERM ?? '—'}, CK: ${s.scores.FINAL_TERM ?? '—'}${s.comment ? ` | Nhận xét GV: ${s.comment}` : ''}`,
        );
      }
      if (lowest && highest && lowest.subjectId !== highest.subjectId) {
        lines.push(
          `  -> Môn điểm cao nhất: ${highest.subjectName} (${highest.average}); Môn điểm thấp nhất cần chú ý: ${lowest.subjectName} (${lowest.average}).`,
        );
      }
    }

    return {
      toolName: 'getChildGrades',
      label: '📊 Bảng điểm của con (PostgreSQL)',
      summaryText: lines.join('\n'),
    };
  }

  private async getParentChildAttendance(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const [childrenAtt, leaves] = await Promise.all([
      this.attendanceService.getMyChildrenAttendance(user),
      this.leaveRequestsService.findMyChildrenRequests(user).catch(() => []),
    ]);
    if (!childrenAtt || childrenAtt.length === 0) return null;

    const lines: string[] = [];
    for (const child of childrenAtt) {
      const history = child.history ?? [];
      const present = history.filter((r: any) => r.status === 'PRESENT').length;
      const late = history.filter((r: any) => r.status === 'LATE').length;
      const excused = history.filter((r: any) => r.status === 'EXCUSED_ABSENCE').length;
      const unexcused = history.filter((r: any) => r.status === 'UNEXCUSED_ABSENCE').length;
      lines.push(
        `Học sinh ${child.fullName} (Lớp ${child.className}): Hôm nay = ${child.today ? child.today.statusLabel : 'Chưa điểm danh'}. Thống kê ${history.length} buổi gần nhất: Có mặt ${present}, Đi muộn ${late}, Vắng có phép ${excused}, Vắng không phép ${unexcused}.`,
      );
    }
    if (leaves.length > 0) {
      lines.push(
        `Đơn xin nghỉ gần đây (${leaves.length} đơn): ` +
          leaves
            .slice(0, 3)
            .map((l: any) => `${l.fromDate} (${l.status}: ${l.reason})`)
            .join('; '),
      );
    }

    return {
      toolName: 'getChildAttendance',
      label: '📅 Chuyên cần & Đơn nghỉ của con',
      summaryText: lines.join('\n'),
    };
  }

  private async getStudentOwnGrades(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const data = await this.gradesService.getMyGrades(user);
    if (!data) return null;

    const subjects = data.subjects ?? [];
    const scored = subjects.filter((s) => typeof s.average === 'number' && s.average > 0);
    const overallAvg =
      scored.length > 0
        ? Math.round((scored.reduce((acc, s) => acc + (s.average ?? 0), 0) / scored.length) * 10) / 10
        : null;
    const overallRank =
      overallAvg === null
        ? 'Chưa xếp loại'
        : overallAvg >= 8
          ? 'Giỏi'
          : overallAvg >= 6.5
            ? 'Khá'
            : overallAvg >= 5
              ? 'Trung bình'
              : 'Yếu';
    const lines = [
      `Bảng điểm cá nhân của ${data.fullName} (Lớp ${data.className}) — ĐTB chung: ${overallAvg ?? 'Chưa có'} (${overallRank})`,
      ...subjects.map(
        (s) =>
          `  • ${s.subjectName}: ĐTB ${s.average ?? '—'} (${s.rank}) | Miệng: ${s.scores.ORAL ?? '—'}, 15p: ${s.scores.MINUTE_15 ?? '—'}, 45p: ${s.scores.MINUTE_45 ?? '—'}, GK: ${s.scores.MID_TERM ?? '—'}, CK: ${s.scores.FINAL_TERM ?? '—'}${s.comment ? ` | Nhận xét: ${s.comment}` : ''}`,
      ),
    ];

    return {
      toolName: 'getMyGrades',
      label: '📊 Bảng điểm cá nhân (PostgreSQL)',
      summaryText: lines.join('\n'),
    };
  }

  private async getStudentOwnAttendance(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const records = await this.attendanceService.getMyAttendance(user);
    const present = records.filter((r) => r.status === 'PRESENT').length;
    const late = records.filter((r) => r.status === 'LATE').length;
    const excused = records.filter((r) => r.status === 'EXCUSED_ABSENCE').length;
    const unexcused = records.filter((r) => r.status === 'UNEXCUSED_ABSENCE').length;

    return {
      toolName: 'getMyAttendance',
      label: '📅 Chuyên cần cá nhân',
      summaryText: `Thống kê ${records.length} buổi gần nhất: Có mặt ${present}, Đi muộn ${late}, Vắng có phép ${excused}, Vắng không phép ${unexcused}. Ghi nhận mới nhất: ${records[0] ? `${records[0].date} — ${records[0].statusLabel}` : 'Chưa có'}.`,
    };
  }

  private async getLearningSummary(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const [homeworks, exams] = await Promise.all([
      this.learningService.listHomeworks({
        userId: user.userId,
        schoolId: user.schoolId,
        role: user.role,
      }),
      this.learningService.listExams({
        userId: user.userId,
        schoolId: user.schoolId,
        role: user.role,
      }),
    ]);

    const lines: string[] = [];
    if (homeworks.length > 0) {
      lines.push(`Bài tập về nhà (${homeworks.length} bài, ${homeworks.filter((h) => !h.done).length} chưa hoàn thành):`);
      for (const hw of homeworks.slice(0, 6)) {
        lines.push(
          `  • [${hw.done ? 'Đã xong' : 'Chưa xong'}] ${hw.subject?.name ?? 'Môn'}: ${hw.title} (Hạn: ${hw.dueDate ? new Date(hw.dueDate).toISOString().slice(0, 10) : 'Không giới hạn'})`,
        );
      }
    }
    if (exams.length > 0) {
      lines.push(`Lịch thi sắp tới (${exams.length} môn):`);
      for (const ex of exams.slice(0, 6)) {
        lines.push(
          `  • ${ex.title} (${ex.subject?.name ?? ''}) — Ngày ${new Date(ex.examDate).toISOString().slice(0, 10)}, ${ex.timeSlot}, Phòng ${ex.room}`,
        );
      }
    }
    if (lines.length === 0) return null;

    return {
      toolName: 'getLearningHomeworkAndExams',
      label: '📝 Bài tập về nhà & Lịch thi',
      summaryText: lines.join('\n'),
    };
  }

  private async getMyTimetableSummary(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const res: any = await this.timetableService.getMySchedule({
      userId: user.userId,
      schoolId: user.schoolId,
      role: user.role as Role,
    });
    const slots = res?.slots ?? [];
    if (slots.length === 0) return null;

    const lines = [
      `Thời khóa biểu (${slots.length} tiết trong tuần):`,
      ...slots.slice(0, 12).map(
        (s: any) =>
          `  • Thứ ${s.dayOfWeek} Tiết ${s.period} (${s.startTime}-${s.endTime}): ${s.subjectName} — GV ${s.teacherName} (${s.room})`,
      ),
    ];

    return {
      toolName: 'getMyTimetable',
      label: '🗓️ Thời khóa biểu cá nhân',
      summaryText: lines.join('\n'),
    };
  }

  private async getUnreadNotificationsSummary(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const inbox = await this.notificationsService.getInbox(
      { userId: user.userId, schoolId: user.schoolId, role: user.role as Role },
      { limit: 5 },
    );
    if (!inbox.items || inbox.items.length === 0) return null;

    const lines = [
      `Hộp thư thông báo (${inbox.unreadCount} chưa đọc / ${inbox.total} tổng):`,
      ...inbox.items.slice(0, 5).map(
        (n: any) =>
          `  • [${n.isRead ? 'Đã đọc' : 'Chưa đọc'}] ${n.title} (${n.senderName}): ${String(n.content ?? '').slice(0, 140)}`,
      ),
    ];

    return {
      toolName: 'getUnreadNotifications',
      label: '🔔 Hộp thư thông báo mới nhất',
      summaryText: lines.join('\n'),
    };
  }

  private async getTeacherLeaveInbox(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const inbox = await this.leaveRequestsService.getInbox(user);
    return {
      toolName: 'getTeacherLeaveInbox',
      label: '📋 Hộp thư đơn xin nghỉ GVCN',
      summaryText: `Có ${inbox.pendingCount} đơn xin nghỉ đang chờ duyệt (tổng ${inbox.items.length} đơn). ` +
        inbox.items
          .slice(0, 5)
          .map((i: any) => `${i.studentName} (${i.className}) nghỉ ${i.fromDate}: ${i.reason} [${i.status}]`)
          .join('; '),
    };
  }

  private async getAdminSchoolOverview(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const ov = await this.schoolsService.getDashboardOverview(user.schoolId);
    const k = ov.kpis;
    return {
      toolName: 'getSchoolDashboardOverview',
      label: '🏫 Thống kê toàn trường (BGH)',
      summaryText: `Toàn trường: ${k.totalStudents} học sinh, ${k.totalTeachers} giáo viên, ${k.totalClasses} lớp (${k.unassignedClasses} lớp chưa có GVCN), ${k.pendingLeaves} đơn xin nghỉ chờ duyệt. Hôm nay đã điểm danh ${k.recordedTodayCount} lượt (Có mặt/Đi muộn: ${k.presentToday}, Vắng: ${k.absentToday}, Tỷ lệ chuyên cần: ${k.attendanceRate ?? 'Chưa có'}%).`,
    };
  }

  private async getAdminGradeAnalytics(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const stats = await this.gradesService.getSchoolAnalytics(user.schoolId);
    const t = stats.totals;
    return {
      toolName: 'getSchoolGradeAnalytics',
      label: '📈 Thống kê Học lực toàn trường',
      summaryText: `Xếp loại học lực (${t.totalStudents} HS): Giỏi ${t.gioi} (${stats.rates.gioi}%), Khá ${t.kha} (${stats.rates.kha}%), Trung bình ${t.trungBinh} (${stats.rates.trungBinh}%), Yếu ${t.yeu} (${stats.rates.yeu}%), Chưa đủ điểm ${t.ungraded}.`,
    };
  }

  private async getTeacherClassesOverview(user: JwtUserPayload): Promise<RagToolOutput | null> {
    if (!this.prisma) return null;
    const teacher = await this.prisma.teacher.findFirst({
      where: { userId: user.userId, schoolId: user.schoolId },
      include: {
        user: { select: { fullName: true } },
        homeroomClasses: {
          include: {
            students: {
              include: {
                student: { select: { id: true, fullName: true, studentCode: true } },
              },
            },
          },
        },
        assignments: {
          include: {
            class: { select: { name: true, gradeLevel: true } },
            subject: { select: { name: true } },
          },
        },
      },
    });
    if (!teacher) return null;

    const lines: string[] = [
      `Giáo viên: ${teacher.user.fullName} (${teacher.teacherCode}${teacher.specialtySubject ? ` · ${teacher.specialtySubject}` : ''})`,
    ];

    if (teacher.homeroomClasses.length > 0) {
      for (const cls of teacher.homeroomClasses) {
        const stuNames = cls.students.map((s) => `${s.student.fullName} (${s.student.studentCode})`).join(', ');
        lines.push(`• Lớp chủ nhiệm ${cls.name} (Khối ${cls.gradeLevel}, ${cls.roomNumber ?? 'Phòng học'}): Sĩ số ${cls.students.length} HS — ${stuNames}`);
      }
    }

    if (teacher.assignments.length > 0) {
      const assignSummary = teacher.assignments
        .map((a) => `${a.subject.name} (${a.class.name})`)
        .join(', ');
      lines.push(`• Phân công giảng dạy (${teacher.assignments.length} lượt): ${assignSummary}`);
    }

    return {
      toolName: 'getTeacherClassesOverview',
      label: '👩‍🏫 Lớp chủ nhiệm & Phân công giảng dạy',
      summaryText: lines.join('\n'),
    };
  }

  private async getAdminStaffAndClassesSummary(user: JwtUserPayload): Promise<RagToolOutput | null> {
    if (!this.prisma) return null;
    const [classes, teachers] = await Promise.all([
      this.prisma.class.findMany({
        where: { schoolId: user.schoolId },
        orderBy: [{ gradeLevel: 'asc' }, { name: 'asc' }],
        include: {
          homeroomTeacher: { include: { user: { select: { fullName: true } } } },
          _count: { select: { students: true } },
        },
      }),
      this.prisma.teacher.findMany({
        where: { schoolId: user.schoolId },
        include: { user: { select: { fullName: true } } },
        orderBy: { teacherCode: 'asc' },
      }),
    ]);

    if (classes.length === 0) return null;
    const classLines = classes.map(
      (c) =>
        `  • Lớp ${c.name} (Khối ${c.gradeLevel}, ${c.roomNumber ?? ''}): ${c._count.students} HS — GVCN: ${c.homeroomTeacher?.user.fullName ?? 'Chưa phân công'}`,
    );
    const specialistLines = teachers
      .filter((t) => t.teacherCode.startsWith('GV-BM'))
      .map((t) => `${t.user.fullName} (${t.specialtySubject ?? 'Chuyên biệt'})`)
      .join(', ');

    return {
      toolName: 'getAdminStaffAndClasses',
      label: '🏫 Danh sách Lớp học & Đội ngũ Giáo viên',
      summaryText: [
        `Tổng số ${classes.length} lớp học và ${teachers.length} giáo viên:`,
        ...classLines,
        specialistLines ? `Giáo viên bộ môn chuyên biệt: ${specialistLines}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  private async getAdminCameraSecuritySummary(user: JwtUserPayload): Promise<RagToolOutput | null> {
    if (!this.prisma) return null;
    const [cameras, alerts] = await Promise.all([
      this.prisma.classroomCamera.findMany({
        where: { schoolId: user.schoolId },
        include: { class: { select: { name: true } } },
      }),
      this.prisma.cameraAlertEvent.findMany({
        where: { schoolId: user.schoolId },
        include: { camera: { select: { name: true } } },
        orderBy: { occurredAt: 'desc' },
        take: 5,
      }),
    ]);
    if (cameras.length === 0) return null;
    const online = cameras.filter((c) => c.status === 'ONLINE').length;
    const parentOpen = cameras.filter((c) => c.parentViewEnabled).map((c) => c.class?.name ?? c.name);
    const newAlerts = alerts.filter((a) => a.status === 'NEW');

    return {
      toolName: 'getCameraSecuritySummary',
      label: '📹 Giám sát Camera & Cảnh báo AI (BGH)',
      summaryText: [
        `Hệ thống Camera: ${cameras.length} thiết bị (${online} Online). Đang mở quyền Phụ huynh (${parentOpen.length} lớp): ${parentOpen.length > 0 ? parentOpen.join(', ') : 'Chưa mở lớp nào'}.`,
        `Cảnh báo AI 2 tầng gần nhất (${newAlerts.length} sự cố mới chưa xử lý):`,
        ...alerts.map(
          (a) =>
            `  • [${a.status}/${a.severity}] ${a.camera.name} — ${a.eventType}${a.stage2Category ? ` (Tầng 2: ${a.stage2Category})` : ''}: ${a.stage2Reason ?? 'Cần kiểm tra'}`,
        ),
      ].join('\n'),
    };
  }

  private async getAdminAuditSummary(user: JwtUserPayload): Promise<RagToolOutput | null> {
    const logs = await this.auditService.findAll(user.schoolId, { page: 1, limit: 8 });
    if (!logs.items || logs.items.length === 0) return null;
    return {
      toolName: 'queryAuditLogs',
      label: '🛡️ Nhật ký Kiểm toán (Audit Log)',
      summaryText:
        'Các thao tác nhạy cảm gần nhất:\n' +
        logs.items
          .map(
            (l: any) =>
              `  • ${new Date(l.createdAt).toISOString().slice(0, 16)} — ${l.actor?.fullName ?? 'Hệ thống'} thực hiện ${l.action} trên ${l.entityName}`,
          )
          .join('\n'),
    };
  }
}
