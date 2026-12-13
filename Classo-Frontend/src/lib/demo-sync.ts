export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface DemoLeaveRequest {
  id: string;
  studentCode: string;
  studentName: string;
  className: string;
  parentName: string;
  parentPhone: string;
  fromDate: string;
  toDate: string;
  reason: string;
  attachments: string[];
  status: LeaveStatus;
  reviewNote: string;
  createdAt: string;
}

export const LEAVE_STORAGE_KEY = 'classo_demo_leave_requests';
export const ATTENDANCE_STORAGE_KEY = 'classo_demo_attendance_sync';
export const GRADES_STORAGE_KEY = 'classo_demo_grades_sync';
export const LOCKED_SEMESTERS_KEY = 'classo_demo_locked_semesters';
export const AUDIT_LOGS_KEY = 'classo_demo_audit_logs';

export interface DemoAuditLog {
  id: string;
  action: 'UPDATE_GRADE' | 'LOCK_GRADEBOOK' | 'UNLOCK_GRADEBOOK' | 'EXPORT_STUDENTS' | 'APPROVE_LEAVE' | 'REJECT_LEAVE' | 'SEND_NOTIFICATION';
  actorName: string;
  actorRole: string;
  entity: string;
  oldSummary: string;
  newSummary: string;
  reason: string;
  ipAddress: string;
  createdAt: string;
}

const DEFAULT_AUDIT_LOGS: DemoAuditLog[] = [
  {
    id: 'al-1',
    action: 'UPDATE_GRADE',
    actorName: 'Nguyễn Văn A',
    actorRole: 'GV Bộ môn Toán',
    entity: 'HS2026-001 (Trần Văn C) · Giữa kỳ Toán',
    oldSummary: '8.0',
    newSummary: '8.5',
    reason: 'Cộng điểm bài kiểm tra bổ sung',
    ipAddress: '113.190.42.18',
    createdAt: '08:15 · 07/12/2026',
  },
  {
    id: 'al-2',
    action: 'EXPORT_STUDENTS',
    actorName: 'Thầy Lê Hoàng Nam',
    actorRole: 'Hiệu trưởng / BGH',
    entity: 'Danh sách học sinh toàn trường (128 HS)',
    oldSummary: '—',
    newSummary: 'Xuất file .xlsx',
    reason: 'Báo cáo thống kê Sở GD&ĐT',
    ipAddress: '113.190.42.10',
    createdAt: '16:40 · 06/12/2026',
  },
  {
    id: 'al-3',
    action: 'APPROVE_LEAVE',
    actorName: 'Nguyễn Văn A',
    actorRole: 'GVCN 10A1',
    entity: 'Đơn nghỉ HS2026-002 (Nguyễn Minh Anh)',
    oldSummary: 'PENDING',
    newSummary: 'APPROVED (1 ngày Vắng phép)',
    reason: 'Đã xác nhận đơn gia đình',
    ipAddress: '113.190.42.18',
    createdAt: '07:10 · 02/12/2026',
  },
];

export function loadLockedSemesters(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCKED_SEMESTERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLockedSemesters(semesters: string[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCKED_SEMESTERS_KEY, JSON.stringify(semesters));
}

export function loadDemoAuditLogs(): DemoAuditLog[] {
  if (typeof window === 'undefined') return DEFAULT_AUDIT_LOGS;
  try {
    const raw = window.localStorage.getItem(AUDIT_LOGS_KEY);
    if (!raw) return DEFAULT_AUDIT_LOGS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_AUDIT_LOGS;
  } catch {
    return DEFAULT_AUDIT_LOGS;
  }
}

export function appendDemoAuditLog(entry: Omit<DemoAuditLog, 'id' | 'createdAt' | 'ipAddress'>) {
  if (typeof window === 'undefined') return;
  const now = new Date();
  const ts = `${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${now.toLocaleDateString('vi-VN')}`;
  const full: DemoAuditLog = {
    ...entry,
    id: `al-${Date.now()}`,
    ipAddress: '127.0.0.1',
    createdAt: ts,
  };
  const next = [full, ...loadDemoAuditLogs()];
  window.localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(next));
  return next;
}

const DEFAULT_LEAVES: DemoLeaveRequest[] = [
  {
    id: 'lr-1',
    studentCode: 'HS2026-002',
    studentName: 'Nguyễn Minh Anh',
    className: '10A1',
    parentName: 'Nguyễn Văn Hùng',
    parentPhone: '0912345678',
    fromDate: '2026-12-02',
    toDate: '2026-12-02',
    reason: 'Con bị sốt nhẹ, gia đình xin phép cho con nghỉ 1 ngày theo dõi tại nhà.',
    attachments: ['don_kham_benh.jpg'],
    status: 'APPROVED',
    reviewNote: 'Đã duyệt. Chúc em mau khỏe.',
    createdAt: '06:45 · 02/12/2026',
  },
  {
    id: 'lr-2',
    studentCode: 'HS2026-001',
    studentName: 'Trần Văn C',
    className: '10A1',
    parentName: 'Trần Văn B',
    parentPhone: '0900000004',
    fromDate: '2026-12-03',
    toDate: '2026-12-03',
    reason: 'Gia đình có việc hiếu ở quê, xin phép cho con nghỉ buổi sáng ngày mai.',
    attachments: [],
    status: 'PENDING',
    reviewNote: '',
    createdAt: '07:05 · Hôm nay',
  },
];

export function loadDemoLeaves(): DemoLeaveRequest[] {
  if (typeof window === 'undefined') return DEFAULT_LEAVES;
  try {
    const raw = window.localStorage.getItem(LEAVE_STORAGE_KEY);
    if (!raw) return DEFAULT_LEAVES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_LEAVES;
  } catch {
    return DEFAULT_LEAVES;
  }
}

export function saveDemoLeaves(items: DemoLeaveRequest[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LEAVE_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('classo:leaves-updated'));
}

/** Khi GVCN duyệt đơn nghỉ, tự đồng bộ Vắng phép vào trạng thái Điểm danh demo */
export function syncApprovedLeaveToAttendance(leave: DemoLeaveRequest) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(ATTENDANCE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : { className: leave.className, students: [] };
    if (Array.isArray(parsed.students)) {
      const idx = parsed.students.findIndex((s: any) => s.studentCode === leave.studentCode);
      if (idx >= 0) {
        parsed.students[idx].status = 'EXCUSED_ABSENCE';
        parsed.students[idx].hasApprovedLeave = true;
        parsed.students[idx].reason = `Có đơn xin nghỉ đã duyệt: ${leave.reason}`;
      } else {
        parsed.students.push({
          studentCode: leave.studentCode,
          status: 'EXCUSED_ABSENCE',
          hasApprovedLeave: true,
          reason: `Có đơn xin nghỉ đã duyệt: ${leave.reason}`,
        });
      }
      parsed.updatedAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      window.localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore sync error
  }
}

export const NOTIFICATIONS_KEY = 'classo_demo_notifications_v1';

export type DemoNotificationScope = 'ALL_SCHOOL' | 'GRADE' | 'CLASS' | 'USER';
export type DemoNotificationCategory = 'GENERAL' | 'ACADEMIC' | 'EVENT' | 'ATTENDANCE' | 'URGENT';
export type DemoNotificationPriority = 'NORMAL' | 'URGENT';

export interface DemoNotification {
  id: string;
  title: string;
  content: string;
  category: DemoNotificationCategory;
  priority: DemoNotificationPriority;
  targetScope: DemoNotificationScope;
  targetLabel: string;
  senderName: string;
  senderRole: 'SCHOOL_ADMIN' | 'TEACHER';
  createdAt: string;
  readByParent: boolean;
  readByTeacher: boolean;
  readCount: number;
  totalRecipients: number;
}

export const DEFAULT_DEMO_NOTIFICATIONS: DemoNotification[] = [
  {
    id: 'ntf-1',
    title: 'Lịch họp Phụ huynh sơ kết Học kỳ I năm học 2026–2027',
    content:
      'Kính mời Quý phụ huynh tham dự buổi họp sơ kết Học kỳ I vào lúc 08:00 Chủ nhật, ngày 14/12/2026 tại phòng học của từng lớp. Nội dung: Báo cáo kết quả học tập, rèn luyện và phương hướng Học kỳ II.',
    category: 'EVENT',
    priority: 'URGENT',
    targetScope: 'ALL_SCHOOL',
    targetLabel: 'Toàn trường (1.240 người nhận)',
    senderName: 'Ban Giám Hiệu — THPT Chu Văn An',
    senderRole: 'SCHOOL_ADMIN',
    createdAt: '07/12/2026 07:30',
    readByParent: false,
    readByTeacher: false,
    readCount: 984,
    totalRecipients: 1240,
  },
  {
    id: 'ntf-2',
    title: 'Nhắc lịch ôn tập kiểm tra cuối kỳ môn Toán lớp 10A1',
    content:
      'Các em học sinh lớp 10A1 hoàn thành bộ đề cương chương III (Hệ thức lượng trong tam giác) trước thứ Năm để thầy chữa bài trên lớp. Phụ huynh vui lòng nhắc nhở con chuẩn bị đầy đủ dụng cụ học tập.',
    category: 'ACADEMIC',
    priority: 'NORMAL',
    targetScope: 'CLASS',
    targetLabel: 'Lớp 10A1 (42 HS & PH)',
    senderName: 'GVCN Nguyễn Văn A',
    senderRole: 'TEACHER',
    createdAt: '06/12/2026 16:45',
    readByParent: false,
    readByTeacher: true,
    readCount: 38,
    totalRecipients: 42,
  },
  {
    id: 'ntf-3',
    title: 'Kế hoạch tham quan hướng nghiệp Khối 10',
    content:
      'Nhà trường tổ chức chương trình trải nghiệm STEM & Hướng nghiệp cho học sinh Khối 10 vào thứ Bảy tuần tới. Xe khởi hành lúc 07:00 tại sân trường.',
    category: 'GENERAL',
    priority: 'NORMAL',
    targetScope: 'GRADE',
    targetLabel: 'Khối 10 (420 người nhận)',
    senderName: 'Ban Giám Hiệu — THPT Chu Văn An',
    senderRole: 'SCHOOL_ADMIN',
    createdAt: '05/12/2026 10:15',
    readByParent: true,
    readByTeacher: true,
    readCount: 391,
    totalRecipients: 420,
  },
  {
    id: 'ntf-4',
    title: 'Khen ngợi tinh thần học tập tuần 14 — Trần Văn C',
    content:
      'Em Trần Văn C đạt điểm 9.5 bài kiểm tra 15 phút môn Toán và tích cực hỗ trợ các bạn trong nhóm học tập. Chúc mừng gia đình!',
    category: 'ACADEMIC',
    priority: 'NORMAL',
    targetScope: 'USER',
    targetLabel: 'Cá nhân: PH Trần Văn B (con Trần Văn C)',
    senderName: 'GVCN Nguyễn Văn A',
    senderRole: 'TEACHER',
    createdAt: '04/12/2026 15:20',
    readByParent: true,
    readByTeacher: true,
    readCount: 1,
    totalRecipients: 1,
  },
];

export function loadDemoNotifications(): DemoNotification[] {
  if (typeof window === 'undefined') return DEFAULT_DEMO_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) return DEFAULT_DEMO_NOTIFICATIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DEMO_NOTIFICATIONS;
  } catch {
    return DEFAULT_DEMO_NOTIFICATIONS;
  }
}

export function saveDemoNotifications(items: DemoNotification[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('classo:notifications-updated'));
}

export function pushDemoNotification(
  input: Omit<DemoNotification, 'id' | 'createdAt' | 'readByParent' | 'readByTeacher' | 'readCount'>,
): DemoNotification {
  const now = new Date();
  const createdAt = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(
    2,
    '0',
  )}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes(),
  ).padStart(2, '0')}`;
  const item: DemoNotification = {
    ...input,
    id: `ntf-${Date.now()}`,
    createdAt,
    readByParent: false,
    readByTeacher: input.senderRole === 'TEACHER',
    readCount: 1,
  };
  const next = [item, ...loadDemoNotifications()];
  saveDemoNotifications(next);
  return item;
}

export function markDemoNotificationRead(id: string, role: 'PARENT' | 'TEACHER') {
  const items = loadDemoNotifications().map((n) => {
    if (n.id !== id) return n;
    if (role === 'PARENT' && !n.readByParent) {
      return { ...n, readByParent: true, readCount: Math.min(n.totalRecipients, n.readCount + 1) };
    }
    if (role === 'TEACHER' && !n.readByTeacher) {
      return { ...n, readByTeacher: true, readCount: Math.min(n.totalRecipients, n.readCount + 1) };
    }
    return n;
  });
  saveDemoNotifications(items);
  return items;
}

export function markAllDemoNotificationsRead(role: 'PARENT' | 'TEACHER') {
  const items = loadDemoNotifications().map((n) => {
    if (role === 'PARENT' && !n.readByParent) {
      return { ...n, readByParent: true, readCount: Math.min(n.totalRecipients, n.readCount + 1) };
    }
    if (role === 'TEACHER' && !n.readByTeacher) {
      return { ...n, readByTeacher: true, readCount: Math.min(n.totalRecipients, n.readCount + 1) };
    }
    return n;
  });
  saveDemoNotifications(items);
  return items;
}

/* ==================== SPRINT 10: SCHOOL FEED & TIMETABLE ==================== */

export const FEED_POSTS_KEY = 'classo_demo_feed_posts_v1';
export const TIMETABLE_KEY = 'classo_demo_timetable_v1';

export interface DemoFeedComment {
  id: string;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: string;
}

export interface DemoFeedPost {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  authorName: string;
  authorRole: string;
  className?: string;
  likes: number;
  likedByMe: boolean;
  comments: DemoFeedComment[];
  createdAt: string;
}

export const DEFAULT_DEMO_FEED_POSTS: DemoFeedPost[] = [
  {
    id: 'feed-1',
    title: 'Phát động Hội thi Khoa học Kỹ thuật & STEM cấp Trường 2026–2027',
    content:
      'Nhà trường trân trọng thông báo mở cổng đăng ký đề tài nghiên cứu Khoa học Kỹ thuật & STEM dành cho học sinh Khối 10, 11, 12. Các nhóm nộp bản đề cương trước ngày 20/12/2026 tại Văn phòng Đoàn trường hoặc qua GVCN.',
    tags: ['Sự kiện', 'Câu lạc bộ'],
    pinned: true,
    authorName: 'Ban Giám Hiệu — THPT Chu Văn An',
    authorRole: 'SCHOOL_ADMIN',
    likes: 48,
    likedByMe: false,
    comments: [
      {
        id: 'cmt-1',
        authorName: 'GVCN Nguyễn Văn A',
        authorRole: 'TEACHER',
        content: 'Lớp 10A1 đã có 3 nhóm đăng ký đề tài AI & Robot, chúc các em đạt giải cao!',
        createdAt: '07/12/2026 08:15',
      },
    ],
    createdAt: '07/12/2026 07:45',
  },
  {
    id: 'feed-2',
    title: 'Vinh danh Top 3 tập thể lớp dẫn đầu phong trào Chuyên cần tháng 11',
    content:
      'Chúc mừng các lớp 10A1 (98.5%), 11A1 (98.1%) và 10A2 (97.6%) đạt thành tích xuất sắc trong phong trào đi học đúng giờ, không có học sinh vắng không phép trong tháng 11.',
    tags: ['Thi đua'],
    pinned: false,
    authorName: 'Đoàn Thanh Niên THPT Chu Văn An',
    authorRole: 'SCHOOL_ADMIN',
    likes: 34,
    likedByMe: true,
    comments: [],
    createdAt: '06/12/2026 14:20',
  },
  {
    id: 'feed-3',
    title: 'CLB Robotics & Lập trình tuyển thành viên khóa mới',
    content:
      'Buổi sinh hoạt trải nghiệm lập trình Arduino & Python sẽ diễn ra vào 15:30 thứ Sáu tại Phòng Máy 1. Hoan nghênh tất cả các bạn học sinh yêu thích công nghệ!',
    tags: ['Câu lạc bộ', 'Học tập'],
    pinned: false,
    authorName: 'Thầy Vũ Quốc Bảo (Tổ Tin học)',
    authorRole: 'TEACHER',
    className: 'Toàn trường',
    likes: 27,
    likedByMe: false,
    comments: [],
    createdAt: '05/12/2026 16:00',
  },
];

export function loadDemoFeedPosts(): DemoFeedPost[] {
  if (typeof window === 'undefined') return DEFAULT_DEMO_FEED_POSTS;
  try {
    const raw = window.localStorage.getItem(FEED_POSTS_KEY);
    if (!raw) return DEFAULT_DEMO_FEED_POSTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DEMO_FEED_POSTS;
  } catch {
    return DEFAULT_DEMO_FEED_POSTS;
  }
}

export function saveDemoFeedPosts(posts: DemoFeedPost[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(FEED_POSTS_KEY, JSON.stringify(posts));
  window.dispatchEvent(new Event('classo:feed-updated'));
}

export interface DemoTimetableSlot {
  day: string;
  period: number;
  time: string;
  subject: string;
  teacher: string;
  room: string;
  accent: string;
}

export const DEFAULT_CLASS_TIMETABLE: Record<string, Record<string, DemoTimetableSlot[]>> = {
  '10A1': {
    'Thứ 2': [
      { day: 'Thứ 2', period: 1, time: '07:15 - 08:00', subject: 'Chào cờ & Sinh hoạt đầu tuần', teacher: 'GVCN Nguyễn Văn A', room: 'Sân trường', accent: 'border-l-amber-500' },
      { day: 'Thứ 2', period: 2, time: '08:05 - 08:50', subject: 'Toán học (Đại số)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
      { day: 'Thứ 2', period: 3, time: '09:05 - 09:50', subject: 'Ngữ văn', teacher: 'Cô Phạm Thu Hà', room: 'Phòng 201', accent: 'border-l-rose-500' },
      { day: 'Thứ 2', period: 4, time: '09:55 - 10:40', subject: 'Tiếng Anh', teacher: 'Cô Lê Mai Anh', room: 'Lab Ngoại ngữ 2', accent: 'border-l-indigo-600' },
      { day: 'Thứ 2', period: 5, time: '10:45 - 11:30', subject: 'Vật lý', teacher: 'Thầy Hoàng Minh Đức', room: 'Phòng TN Lý 1', accent: 'border-l-emerald-600' },
    ],
    'Thứ 3': [
      { day: 'Thứ 3', period: 1, time: '07:15 - 08:00', subject: 'Toán học (Hình học)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
      { day: 'Thứ 3', period: 2, time: '08:05 - 08:50', subject: 'Hóa học', teacher: 'Cô Đặng Thị Lan', room: 'Phòng TN Hóa', accent: 'border-l-teal-600' },
      { day: 'Thứ 3', period: 3, time: '09:05 - 09:50', subject: 'Tin học', teacher: 'Thầy Vũ Quốc Bảo', room: 'Phòng Máy 1', accent: 'border-l-cyan-600' },
      { day: 'Thứ 3', period: 4, time: '09:55 - 10:40', subject: 'Lịch sử', teacher: 'Cô Trần Mỹ Linh', room: 'Phòng 201', accent: 'border-l-orange-500' },
      { day: 'Thứ 3', period: 5, time: '10:45 - 11:30', subject: 'Giáo dục thể chất', teacher: 'Thầy Đỗ Tuấn Kiệt', room: 'Nhà đa năng', accent: 'border-l-emerald-600' },
    ],
    'Thứ 4': [
      { day: 'Thứ 4', period: 1, time: '07:15 - 08:00', subject: 'Ngữ văn', teacher: 'Cô Phạm Thu Hà', room: 'Phòng 201', accent: 'border-l-rose-500' },
      { day: 'Thứ 4', period: 2, time: '08:05 - 08:50', subject: 'Tiếng Anh', teacher: 'Cô Lê Mai Anh', room: 'Phòng 201', accent: 'border-l-indigo-600' },
      { day: 'Thứ 4', period: 3, time: '09:05 - 09:50', subject: 'Toán học (Đại số)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
      { day: 'Thứ 4', period: 4, time: '09:55 - 10:40', subject: 'Sinh học', teacher: 'Cô Bùi Ngọc Ánh', room: 'Phòng TN Sinh', accent: 'border-l-lime-600' },
    ],
    'Thứ 5': [
      { day: 'Thứ 5', period: 1, time: '07:15 - 08:00', subject: 'Vật lý', teacher: 'Thầy Hoàng Minh Đức', room: 'Phòng 201', accent: 'border-l-emerald-600' },
      { day: 'Thứ 5', period: 2, time: '08:05 - 08:50', subject: 'Địa lý', teacher: 'Thầy Ngô Thanh Tùng', room: 'Phòng 201', accent: 'border-l-amber-600' },
      { day: 'Thứ 5', period: 3, time: '09:05 - 09:50', subject: 'Tin học (Thực hành)', teacher: 'Thầy Vũ Quốc Bảo', room: 'Phòng Máy 1', accent: 'border-l-cyan-600' },
      { day: 'Thứ 5', period: 4, time: '09:55 - 10:40', subject: 'Toán học (Ôn tập)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
    ],
    'Thứ 6': [
      { day: 'Thứ 6', period: 1, time: '07:15 - 08:00', subject: 'Tiếng Anh (Giao tiếp)', teacher: 'Cô Lê Mai Anh', room: 'Lab Ngoại ngữ 2', accent: 'border-l-indigo-600' },
      { day: 'Thứ 6', period: 2, time: '08:05 - 08:50', subject: 'Hóa học', teacher: 'Cô Đặng Thị Lan', room: 'Phòng 201', accent: 'border-l-teal-600' },
      { day: 'Thứ 6', period: 3, time: '09:05 - 09:50', subject: 'Ngữ văn', teacher: 'Cô Phạm Thu Hà', room: 'Phòng 201', accent: 'border-l-rose-500' },
      { day: 'Thứ 6', period: 4, time: '09:55 - 10:40', subject: 'Sinh hoạt lớp 10A1', teacher: 'GVCN Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-amber-500' },
    ],
  },
};

export function loadDemoTimetable(className = '10A1'): Record<string, DemoTimetableSlot[]> {
  if (typeof window === 'undefined') return DEFAULT_CLASS_TIMETABLE['10A1'];
  try {
    const raw = window.localStorage.getItem(TIMETABLE_KEY);
    if (!raw) return DEFAULT_CLASS_TIMETABLE[className] ?? DEFAULT_CLASS_TIMETABLE['10A1'];
    const parsed = JSON.parse(raw);
    return parsed[className] ?? DEFAULT_CLASS_TIMETABLE[className] ?? DEFAULT_CLASS_TIMETABLE['10A1'];
  } catch {
    return DEFAULT_CLASS_TIMETABLE['10A1'];
  }
}

export function saveDemoTimetable(className: string, schedule: Record<string, DemoTimetableSlot[]>) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(TIMETABLE_KEY);
    const parsed = raw ? JSON.parse(raw) : { ...DEFAULT_CLASS_TIMETABLE };
    parsed[className] = schedule;
    window.localStorage.setItem(TIMETABLE_KEY, JSON.stringify(parsed));
    window.dispatchEvent(new Event('classo:timetable-updated'));
  } catch {
    // ignore
  }
}

/* ==================== SPRINT 11: REALTIME CHAT ==================== */

export const CHAT_MESSAGES_KEY = 'classo_demo_chat_messages_v1';

export type DemoChatRole = 'TEACHER' | 'PARENT' | 'STUDENT';

export interface DemoChatRoom {
  roomKey: string;
  name: string;
  subtitle: string;
  roomType: 'CLASS' | 'DIRECT';
  memberCount: number;
}

export interface DemoChatMessage {
  id: string;
  roomKey: string;
  senderName: string;
  senderRole: DemoChatRole;
  content: string;
  createdAt: string;
}

export const DEFAULT_DEMO_CHAT_ROOMS: DemoChatRoom[] = [
  {
    roomKey: 'class:10A1',
    name: 'Nhóm Lớp 10A1 — Phụ huynh & GVCN',
    subtitle: '42 thành viên · Trao đổi chung lớp 10A1',
    roomType: 'CLASS',
    memberCount: 42,
  },
  {
    roomKey: 'class:10A1-study',
    name: 'Nhóm Học tập 10A1 — Ôn thi HK1',
    subtitle: '36 học sinh & GV Bộ môn',
    roomType: 'CLASS',
    memberCount: 36,
  },
  {
    roomKey: 'dm:teacherA_parentB',
    name: 'GVCN Nguyễn Văn A ↔ PH Trần Văn B',
    subtitle: 'Chat 1-1 riêng tư · HS Trần Văn C (10A1)',
    roomType: 'DIRECT',
    memberCount: 2,
  },
  {
    roomKey: 'dm:teacherA_parentMinh',
    name: 'GVCN Nguyễn Văn A ↔ PH Lê Thị Minh',
    subtitle: 'Chat 1-1 riêng tư · HS Lê Hoàng Nam (10A1)',
    roomType: 'DIRECT',
    memberCount: 2,
  },
];

export const DEFAULT_DEMO_CHAT_MESSAGES: DemoChatMessage[] = [
  {
    id: 'cmsg-1',
    roomKey: 'class:10A1',
    senderName: 'GVCN Nguyễn Văn A',
    senderRole: 'TEACHER',
    content: 'Chào Quý phụ huynh lớp 10A1! Chủ nhật tuần này (14/12) lúc 08:00 lớp tổ chức họp sơ kết Học kỳ I tại Phòng 201 ạ.',
    createdAt: '08:05',
  },
  {
    id: 'cmsg-2',
    roomKey: 'class:10A1',
    senderName: 'PH Trần Văn B',
    senderRole: 'PARENT',
    content: 'Cảm ơn thầy ạ! Gia đình em Trần Văn C sẽ có mặt đầy đủ đúng giờ.',
    createdAt: '08:12',
  },
  {
    id: 'cmsg-3',
    roomKey: 'class:10A1-study',
    senderName: 'GVCN Nguyễn Văn A',
    senderRole: 'TEACHER',
    content: 'Các em nhớ xem kỹ bài 4 và bài 5 trong đề cương Chương III Toán nhé, tiết 4 thứ Năm thầy sẽ chữa chi tiết.',
    createdAt: '09:10',
  },
  {
    id: 'cmsg-4',
    roomKey: 'class:10A1-study',
    senderName: 'Trần Văn C (HS)',
    senderRole: 'STUDENT',
    content: 'Dạ vâng ạ! Nhóm em đã làm xong 4 bài đầu, còn câu c bài 5 sẽ nhờ thầy hướng dẫn thêm ạ.',
    createdAt: '09:14',
  },
  {
    id: 'cmsg-5',
    roomKey: 'dm:teacherA_parentB',
    senderName: 'PH Trần Văn B',
    senderRole: 'PARENT',
    content: 'Thầy ơi, tuần này cháu C ở nhà học Toán khá chăm, không biết trên lớp cháu có tập trung không ạ?',
    createdAt: '08:40',
  },
  {
    id: 'cmsg-6',
    roomKey: 'dm:teacherA_parentB',
    senderName: 'GVCN Nguyễn Văn A',
    senderRole: 'TEACHER',
    content: 'Cháu C tiến bộ rõ rệt bác ạ! Bài kiểm tra 15 phút vừa rồi cháu được 9.5 và rất hăng hái phát biểu trên lớp.',
    createdAt: '08:45',
  },
  {
    id: 'cmsg-7',
    roomKey: 'dm:teacherA_parentMinh',
    senderName: 'GVCN Nguyễn Văn A',
    senderRole: 'TEACHER',
    content: 'Chị Minh ơi, em đã duyệt đơn xin nghỉ phép cho cháu Nam rồi chị nhé. Chúc cháu mau khỏe!',
    createdAt: '07:50',
  },
];

export function loadDemoChatMessages(): DemoChatMessage[] {
  if (typeof window === 'undefined') return DEFAULT_DEMO_CHAT_MESSAGES;
  try {
    const raw = window.localStorage.getItem(CHAT_MESSAGES_KEY);
    if (!raw) return DEFAULT_DEMO_CHAT_MESSAGES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DEMO_CHAT_MESSAGES;
  } catch {
    return DEFAULT_DEMO_CHAT_MESSAGES;
  }
}

export function appendDemoChatMessage(
  input: Omit<DemoChatMessage, 'id' | 'createdAt'>,
): DemoChatMessage[] {
  const now = new Date();
  const createdAt = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes(),
  ).padStart(2, '0')}`;
  const msg: DemoChatMessage = {
    ...input,
    id: `cmsg-${Date.now()}`,
    createdAt,
  };
  const next = [...loadDemoChatMessages(), msg];
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('classo:chat-updated'));
  }
  return next;
}
