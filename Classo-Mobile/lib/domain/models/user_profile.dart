import 'auth_session.dart';
import 'portal_models.dart';

/// Con của Phụ huynh (lấy từ `GET /auth/me` -> `children`).
class ChildSummary {
  const ChildSummary({
    required this.id,
    required this.fullName,
    required this.studentCode,
    this.classId = '',
    required this.className,
    required this.homeroomTeacherName,
  });

  final String id;
  final String fullName;
  final String studentCode;
  final String classId;
  final String className;
  final String homeroomTeacherName;
}

/// Phân công giảng dạy của Giáo viên (lớp + môn).
class TeachingAssignment {
  const TeachingAssignment({required this.className, required this.subjectName});

  final String className;
  final String subjectName;
}

/// Hồ sơ đầy đủ theo vai trò, đồng bộ từ `GET /api/v1/auth/me`.
class UserProfile {
  const UserProfile({
    required this.role,
    required this.fullName,
    required this.schoolName,
    this.academicYearName = '',
    this.studentCode = '',
    this.className = '',
    this.homeroomTeacherName = '',
    this.teacherCode = '',
    this.specialtySubject = '',
    this.children = const [],
    this.homeroomClasses = const [],
    this.assignments = const [],
  });

  final UserRole role;
  final String fullName;
  final String schoolName;
  final String academicYearName;

  // Học sinh
  final String studentCode;
  final String className;
  final String homeroomTeacherName;

  // Giáo viên
  final String teacherCode;
  final String specialtySubject;
  final List<String> homeroomClasses;
  final List<TeachingAssignment> assignments;

  // Phụ huynh
  final List<ChildSummary> children;

  /// Lớp dùng hiển thị tiêu đề Thời khóa biểu.
  String get primaryClassName {
    if (role == UserRole.student) return className;
    if (role == UserRole.parent && children.isNotEmpty) return children.first.className;
    if (role == UserRole.teacher && homeroomClasses.isNotEmpty) return homeroomClasses.first;
    return '';
  }

  static String _homeroomName(Map<String, dynamic>? cls) {
    final ht = cls?['homeroomTeacher'] as Map<String, dynamic>?;
    final u = ht?['user'] as Map<String, dynamic>?;
    return (u?['fullName'] ?? '').toString();
  }

  factory UserProfile.fromMeJson(Map<String, dynamic> json, {required AuthSession session}) {
    final school = json['currentSchool'] as Map<String, dynamic>?;
    final year = json['currentAcademicYear'] as Map<String, dynamic>?;
    final role = UserRole.fromApi((json['currentRole'] ?? session.role.apiValue)?.toString());

    final stu = json['studentProfile'] as Map<String, dynamic>?;
    final stuClass = stu?['currentClass'] as Map<String, dynamic>?;

    final teacher = json['teacherProfile'] as Map<String, dynamic>?;
    final homerooms = (teacher?['homeroomClasses'] as List<dynamic>? ?? [])
        .map((c) => ((c as Map<String, dynamic>)['name'] ?? '').toString())
        .where((n) => n.isNotEmpty)
        .toList();
    final assignments = (teacher?['assignments'] as List<dynamic>? ?? []).map((a) {
      final m = a as Map<String, dynamic>;
      return TeachingAssignment(
        className: ((m['class'] as Map<String, dynamic>?)?['name'] ?? '').toString(),
        subjectName: ((m['subject'] as Map<String, dynamic>?)?['name'] ?? '').toString(),
      );
    }).toList();

    final children = (json['children'] as List<dynamic>? ?? []).map((c) {
      final m = c as Map<String, dynamic>;
      final cls = m['currentClass'] as Map<String, dynamic>?;
      return ChildSummary(
        id: (m['id'] ?? '').toString(),
        fullName: (m['fullName'] ?? '').toString(),
        studentCode: (m['studentCode'] ?? '').toString(),
        classId: (cls?['id'] ?? '').toString(),
        className: (cls?['name'] ?? 'Chưa xếp lớp').toString(),
        homeroomTeacherName: _homeroomName(cls),
      );
    }).toList();

    return UserProfile(
      role: role,
      fullName: (json['fullName'] ?? session.fullName).toString(),
      schoolName: (school?['name'] ?? session.schoolName).toString(),
      academicYearName: (year?['name'] ?? '').toString(),
      studentCode: (stu?['studentCode'] ?? '').toString(),
      className: (stuClass?['name'] ?? '').toString(),
      homeroomTeacherName: _homeroomName(stuClass),
      teacherCode: (teacher?['teacherCode'] ?? '').toString(),
      specialtySubject: (teacher?['specialtySubject'] ?? '').toString(),
      homeroomClasses: homerooms,
      assignments: assignments,
      children: children,
    );
  }

  /// Hồ sơ tối thiểu khi chưa tải được `/auth/me` (mất mạng).
  factory UserProfile.fromSession(AuthSession session) {
    return UserProfile(
      role: session.role,
      fullName: session.fullName,
      schoolName: session.schoolName,
    );
  }

  /// Dữ liệu trải nghiệm Demo/Offline (không dùng cho tài khoản thật).
  factory UserProfile.demo(AuthSession session) {
    switch (session.role) {
      case UserRole.student:
        return UserProfile(
          role: session.role,
          fullName: session.fullName,
          schoolName: session.schoolName,
          academicYearName: '2026-2027',
          studentCode: 'HS5A1-01',
          className: '5A1',
          homeroomTeacherName: 'Cô Trần Thị Mai',
        );
      case UserRole.teacher:
        return UserProfile(
          role: session.role,
          fullName: session.fullName,
          schoolName: session.schoolName,
          academicYearName: '2026-2027',
          teacherCode: 'GV-5A1',
          specialtySubject: 'Giáo viên Chủ nhiệm Khối 5',
          homeroomClasses: const ['5A1'],
          assignments: const [
            TeachingAssignment(className: '5A1', subjectName: 'Toán'),
            TeachingAssignment(className: '5A1', subjectName: 'Tiếng Việt'),
          ],
        );
      case UserRole.schoolNurse:
        return UserProfile(
          role: session.role,
          fullName: session.fullName,
          schoolName: session.schoolName,
          academicYearName: '2026-2027',
        );
      case UserRole.schoolAdmin:
        return UserProfile(
          role: session.role,
          fullName: session.fullName,
          schoolName: session.schoolName,
          academicYearName: '2026-2027',
        );
      case UserRole.parent:
        return UserProfile(
          role: session.role,
          fullName: session.fullName,
          schoolName: session.schoolName,
          academicYearName: '2026-2027',
          children: const [
            ChildSummary(
              id: 'demo-student-1',
              fullName: 'Trần Minh Khang',
              studentCode: 'HS5A1-01',
              classId: 'demo-class-5a1',
              className: '5A1',
              homeroomTeacherName: 'Cô Trần Thị Mai',
            ),
          ],
        );
    }
  }
}

/// Trạng thái điểm danh hôm nay của 1 học sinh.
class AttendanceToday {
  const AttendanceToday({
    required this.studentName,
    required this.className,
    required this.status,
    required this.statusLabel,
    this.recordedBy,
    this.reason,
  });

  final String studentName;
  final String className;

  /// `null` nghĩa là GV chưa điểm danh hôm nay.
  final AttendanceStatus? status;
  final String statusLabel;
  final String? recordedBy;
  final String? reason;
}

/// KPI tổng quan toàn trường cho Ban Giám Hiệu (`GET /schools/dashboard`).
class AdminDashboardSummary {
  const AdminDashboardSummary({
    required this.totalStudents,
    required this.totalTeachers,
    required this.totalClasses,
    required this.pendingLeaves,
    required this.recordedTodayCount,
    required this.presentToday,
    required this.absentToday,
    required this.attendanceRate,
  });

  final int totalStudents;
  final int totalTeachers;
  final int totalClasses;
  final int pendingLeaves;
  final int recordedTodayCount;
  final int presentToday;
  final int absentToday;
  final double? attendanceRate;

  factory AdminDashboardSummary.fromJson(Map<String, dynamic> json) {
    final k = (json['kpis'] as Map<String, dynamic>?) ?? json;
    int n(String key) => (k[key] as num?)?.toInt() ?? 0;
    return AdminDashboardSummary(
      totalStudents: n('totalStudents'),
      totalTeachers: n('totalTeachers'),
      totalClasses: n('totalClasses'),
      pendingLeaves: n('pendingLeaves'),
      recordedTodayCount: n('recordedTodayCount'),
      presentToday: n('presentToday'),
      absentToday: n('absentToday'),
      attendanceRate: (k['attendanceRate'] as num?)?.toDouble(),
    );
  }
}

/// Đơn xin nghỉ trong hộp thư duyệt của GVCN / BGH.
class LeaveInboxItem {
  const LeaveInboxItem({
    required this.id,
    required this.studentName,
    required this.className,
    required this.parentName,
    required this.fromDate,
    required this.toDate,
    required this.reason,
    required this.status,
    this.reviewNote,
  });

  final String id;
  final String studentName;
  final String className;
  final String parentName;
  final String fromDate;
  final String toDate;
  final String reason;
  final LeaveRequestStatus status;
  final String? reviewNote;

  factory LeaveInboxItem.fromJson(Map<String, dynamic> json) {
    final st = (json['status'] ?? 'PENDING').toString().toUpperCase();
    final parent = json['parent'] as Map<String, dynamic>?;
    return LeaveInboxItem(
      id: (json['id'] ?? '').toString(),
      studentName: (json['studentName'] ?? '').toString(),
      className: (json['className'] ?? '').toString(),
      parentName: (parent?['fullName'] ?? '').toString(),
      fromDate: (json['fromDate'] ?? '').toString(),
      toDate: (json['toDate'] ?? '').toString(),
      reason: (json['reason'] ?? '').toString(),
      status: st == 'APPROVED'
          ? LeaveRequestStatus.approved
          : st == 'REJECTED'
              ? LeaveRequestStatus.rejected
              : LeaveRequestStatus.pending,
      reviewNote: json['reviewNote']?.toString(),
    );
  }

  LeaveInboxItem copyWith({LeaveRequestStatus? status, String? reviewNote}) {
    return LeaveInboxItem(
      id: id,
      studentName: studentName,
      className: className,
      parentName: parentName,
      fromDate: fromDate,
      toDate: toDate,
      reason: reason,
      status: status ?? this.status,
      reviewNote: reviewNote ?? this.reviewNote,
    );
  }
}

/// Phòng chat thực tế từ `GET /chat/rooms`.
class ChatRoomSummary {
  const ChatRoomSummary({
    required this.roomKey,
    required this.name,
    required this.subtitle,
    required this.roomType,
  });

  final String roomKey;
  final String name;
  final String subtitle;
  final String roomType; // CLASS | DIRECT

  factory ChatRoomSummary.fromJson(Map<String, dynamic> json) {
    return ChatRoomSummary(
      roomKey: (json['roomKey'] ?? '').toString(),
      name: (json['name'] ?? 'Phòng chat').toString(),
      subtitle: (json['subtitle'] ?? '').toString(),
      roomType: (json['roomType'] ?? 'CLASS').toString(),
    );
  }
}

/// Bài tập về nhà cho Học sinh (`GET /learning/homeworks`).
class HomeworkSummary {
  const HomeworkSummary({
    required this.id,
    required this.title,
    required this.subjectName,
    required this.dueDate,
    required this.done,
  });

  final String id;
  final String title;
  final String subjectName;
  final String dueDate;
  final bool done;

  HomeworkSummary copyWith({bool? done}) {
    return HomeworkSummary(
      id: id,
      title: title,
      subjectName: subjectName,
      dueDate: dueDate,
      done: done ?? this.done,
    );
  }
}

/// Thống kê học lực toàn trường cho BGH (`GET /grades/analytics`).
class SchoolAnalyticsSummary {
  const SchoolAnalyticsSummary({
    required this.gioi,
    required this.kha,
    required this.trungBinh,
    required this.yeu,
    required this.ungraded,
    required this.totalStudents,
  });

  final int gioi;
  final int kha;
  final int trungBinh;
  final int yeu;
  final int ungraded;
  final int totalStudents;

  factory SchoolAnalyticsSummary.fromJson(Map<String, dynamic> json) {
    final t = (json['totals'] as Map<String, dynamic>?) ?? json;
    int n(String key) => (t[key] as num?)?.toInt() ?? 0;
    return SchoolAnalyticsSummary(
      gioi: n('gioi'),
      kha: n('kha'),
      trungBinh: n('trungBinh'),
      yeu: n('yeu'),
      ungraded: n('ungraded'),
      totalStudents: n('totalStudents'),
    );
  }
}

String computeRankFromGpa(double avg) {
  if (avg <= 0) return 'Chưa có điểm';
  if (avg >= 8.0) return 'Giỏi';
  if (avg >= 6.5) return 'Khá';
  if (avg >= 5.0) return 'Trung bình';
  return 'Yếu';
}

