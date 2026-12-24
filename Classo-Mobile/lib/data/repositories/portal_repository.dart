import '../../domain/models/auth_session.dart';
import '../../domain/models/portal_models.dart';
import '../../domain/models/user_profile.dart';
import '../services/classo_api_client.dart';
import '../services/offline_cache_service.dart';

/// Repository cung cấp dữ liệu Điểm danh, Thời khóa biểu, Bảng điểm & Thông báo.
/// Tự động gọi API thật khi có token JWT, lưu Offline Cache bằng SharedPreferences
/// và trả dữ liệu cache khi thiết bị mất mạng.
class PortalRepository {
  PortalRepository({
    required ClassoApiClient apiClient,
    OfflineCacheService? cacheService,
  })  : _apiClient = apiClient,
        _cacheService = cacheService;

  final ClassoApiClient _apiClient;
  final OfflineCacheService? _cacheService;

  final List<LeaveRequestItem> _demoLeaves = [
    const LeaveRequestItem(
      id: 'lv-1',
      fromDate: '08/12/2026',
      toDate: '08/12/2026',
      reason: 'Con bị sốt nhẹ cần nghỉ ở nhà theo dõi',
      status: LeaveRequestStatus.approved,
      reviewNote: 'GVCN Cô Trần Thị Mai đã duyệt và đồng bộ Điểm danh.',
    ),
  ];

  final List<FeedPostItem> _demoFeed = [
    const FeedPostItem(
      id: 'feed-1',
      title: 'Phát động Hội thi Khoa học Kỹ thuật & STEM 2026–2027',
      content:
          'Mở cổng đăng ký Hội thi Viết chữ đẹp & Giữ vở sạch dành cho Khối 1–5. Hạn đăng ký trước 20/11/2026.',
      authorName: 'Ban Giám Hiệu — Trường Tiểu học Kim Đồng',
      tag: 'Sự kiện',
      createdAt: '07/12/2026 07:45',
      pinned: true,
      likes: 48,
      likedByMe: false,
    ),
    const FeedPostItem(
      id: 'feed-2',
      title: 'Vinh danh Top 3 tập thể lớp dẫn đầu Chuyên cần tháng 11',
      content: 'Chúc mừng lớp 5A1 (98.5%), 1A1 (98.1%) và 2A1 (97.6%) dẫn đầu chuyên cần tuần này.',
      authorName: 'Liên đội Trường Tiểu học Kim Đồng',
      tag: 'Thi đua',
      createdAt: '06/12/2026 14:20',
      pinned: false,
      likes: 34,
      likedByMe: true,
    ),
  ];

  final Map<String, List<ChatMessageItem>> _demoChats = {
    'dm:teacherA_parentB': [
      const ChatMessageItem(
        id: 'm-1',
        roomKey: 'dm:teacherA_parentB',
        senderName: 'PH Trần Văn B',
        isMe: true,
        content: 'Thầy ơi, tuần này cháu C trên lớp có tập trung học không ạ?',
        createdAt: '08:40',
      ),
      const ChatMessageItem(
        id: 'm-2',
        roomKey: 'dm:teacherA_parentB',
        senderName: 'GVCN Cô Trần Thị Mai',
        isMe: false,
        content: 'Cháu C tiến bộ rõ rệt bác ạ! Bài 15p Toán đạt 9.5 và rất hăng hái phát biểu.',
        createdAt: '08:45',
      ),
    ],
    'class:5A1': [
      const ChatMessageItem(
        id: 'm-3',
        roomKey: 'class:5A1',
        senderName: 'GVCN Cô Trần Thị Mai',
        isMe: false,
        content: 'Chủ nhật 13/12 lúc 08:00 lớp 5A1 họp phụ huynh sơ kết Học kỳ I tại Phòng A301 ạ.',
        createdAt: '08:05',
      ),
    ],
  };

  /// Lấy hồ sơ phân quyền thực tế của tài khoản đang đăng nhập (`GET /auth/me`).
  Future<UserProfile> fetchUserProfile(AuthSession session) async {
    if (session.isDemo) {
      return UserProfile.demo(session);
    }
    try {
      final data = await _apiClient.get('/auth/me');
      return UserProfile.fromMeJson(data, session: session);
    } catch (_) {
      return UserProfile.fromSession(session);
    }
  }

  /// Lấy trạng thái điểm danh hôm nay theo vai trò (Phụ huynh / Học sinh).
  Future<AttendanceToday?> fetchTodayAttendance(AuthSession session) async {
    if (session.isDemo) {
      return const AttendanceToday(
        studentName: 'Trần Minh Khang',
        className: '5A1',
        status: AttendanceStatus.present,
        statusLabel: 'Đã đến trường đúng giờ',
        recordedBy: 'GVCN Cô Trần Thị Mai · Chuyên cần 98.5%',
      );
    }

    try {
      if (session.role == UserRole.parent) {
        final res = await _apiClient.get('/attendance/my-children');
        final list = res['data'] as List<dynamic>? ?? [];
        if (list.isEmpty) return null;
        final first = list.first as Map<String, dynamic>;
        final today = first['today'] as Map<String, dynamic>?;
        return AttendanceToday(
          studentName: (first['fullName'] ?? '').toString(),
          className: (first['className'] ?? '').toString(),
          status: today != null
              ? AttendanceStatus.fromApi(today['status']?.toString())
              : null,
          statusLabel: today != null
              ? (today['statusLabel'] ?? 'Đã điểm danh').toString()
              : 'Chưa có dữ liệu điểm danh hôm nay',
          recordedBy: today?['recordedBy']?.toString(),
          reason: today?['reason']?.toString(),
        );
      }

      if (session.role == UserRole.student) {
        final res = await _apiClient.get('/attendance/my-records');
        final list = res['data'] as List<dynamic>? ?? [];
        final todayIso = DateTime.now().toIso8601String().substring(0, 10);
        Map<String, dynamic>? todayRec;
        for (final item in list) {
          final m = item as Map<String, dynamic>;
          if (m['date']?.toString() == todayIso) {
            todayRec = m;
            break;
          }
        }
        final latest = todayRec ?? (list.isNotEmpty ? list.first as Map<String, dynamic> : null);
        return AttendanceToday(
          studentName: session.fullName,
          className: '',
          status: latest != null
              ? AttendanceStatus.fromApi(latest['status']?.toString())
              : null,
          statusLabel: todayRec != null
              ? (todayRec['statusLabel'] ?? 'Đã điểm danh').toString()
              : (latest != null
                  ? 'Gần nhất (${latest['date']}): ${latest['statusLabel']}'
                  : 'Chưa có lịch sử điểm danh'),
          recordedBy: latest?['recordedBy']?.toString(),
          reason: latest?['reason']?.toString(),
        );
      }
    } catch (_) {
      // Mất mạng / chưa có điểm danh
    }
    return null;
  }

  /// KPI tổng quan toàn trường cho BGH (`GET /schools/dashboard`).
  Future<AdminDashboardSummary?> fetchAdminDashboard({required bool isDemo}) async {
    if (isDemo) {
      return const AdminDashboardSummary(
        totalStudents: 480,
        totalTeachers: 32,
        totalClasses: 12,
        pendingLeaves: 2,
        recordedTodayCount: 450,
        presentToday: 442,
        absentToday: 8,
        attendanceRate: 98.2,
      );
    }
    try {
      final data = await _apiClient.get('/schools/dashboard');
      return AdminDashboardSummary.fromJson(data);
    } catch (_) {
      return null;
    }
  }

  /// Thống kê học lực toàn trường cho BGH (`GET /grades/analytics`).
  Future<SchoolAnalyticsSummary?> fetchSchoolAnalytics({required bool isDemo}) async {
    if (isDemo) {
      return const SchoolAnalyticsSummary(
        gioi: 185,
        kha: 210,
        trungBinh: 72,
        yeu: 13,
        ungraded: 0,
        totalStudents: 480,
      );
    }
    try {
      final data = await _apiClient.get('/grades/analytics');
      return SchoolAnalyticsSummary.fromJson(data);
    } catch (_) {
      return null;
    }
  }

  /// Danh sách bài tập về nhà cho Học sinh (`GET /learning/homeworks`).
  Future<List<HomeworkSummary>> fetchHomeworks({required bool isDemo}) async {
    if (isDemo) {
      return const [
        HomeworkSummary(
          id: 'demo-hw-1',
          title: 'Hoàn thành bài tập Chương III Hàm số bậc hai',
          subjectName: 'Toán học',
          dueDate: '2026-12-20',
          done: false,
        ),
      ];
    }
    try {
      final res = await _apiClient.get('/learning/homeworks');
      final list = res['data'] as List<dynamic>? ?? [];
      return list.map((e) {
        final m = e as Map<String, dynamic>;
        final sub = m['subject'] as Map<String, dynamic>?;
        final due = m['dueDate']?.toString() ?? '';
        return HomeworkSummary(
          id: (m['id'] ?? '').toString(),
          title: (m['title'] ?? '').toString(),
          subjectName: (sub?['name'] ?? 'Môn học').toString(),
          dueDate: due.length >= 10 ? due.substring(0, 10) : due,
          done: m['done'] == true,
        );
      }).toList();
    } catch (_) {
      return const [];
    }
  }

  Future<bool> toggleHomework(String homeworkId, {required bool isDemo}) async {
    if (isDemo) return true;
    try {
      final res = await _apiClient.patch('/learning/homeworks/$homeworkId/toggle');
      return res['done'] == true;
    } catch (_) {
      return false;
    }
  }

  /// Hộp thư đơn xin nghỉ dành cho GVCN & Ban Giám Hiệu (`GET /leave-requests/inbox`).
  Future<List<LeaveInboxItem>> fetchLeaveInbox({required bool isDemo}) async {
    if (isDemo) {
      return const [
        LeaveInboxItem(
          id: 'inbox-1',
          studentName: 'Trần Minh Khang',
          className: '5A1',
          parentName: 'Trần Văn Minh',
          fromDate: '2026-12-16',
          toDate: '2026-12-16',
          reason: 'Cháu đi khám định kỳ buổi sáng',
          status: LeaveRequestStatus.pending,
        ),
      ];
    }
    try {
      final data = await _apiClient.get('/leave-requests/inbox');
      final items = data['items'] as List<dynamic>? ?? [];
      return items
          .map((e) => LeaveInboxItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<bool> reviewLeaveRequest({
    required String id,
    required bool approve,
    String? reviewNote,
    required bool isDemo,
  }) async {
    if (isDemo) return true;
    try {
      await _apiClient.patch(
        '/leave-requests/$id/review',
        body: {
          'status': approve ? 'APPROVED' : 'REJECTED',
          if (reviewNote != null && reviewNote.trim().isNotEmpty)
            'reviewNote': reviewNote.trim(),
        },
      );
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<List<TimetableSlot>> fetchTodayTimetable({required bool isDemo}) async {
    if (!isDemo) {
      try {
        final data = await _apiClient.get('/timetable/my-schedule');
        final rawSlots = data['slots'] as List<dynamic>? ?? [];
        if (rawSlots.isNotEmpty) {
          final parsed = rawSlots
              .map(
                (item) => TimetableSlot(
                  dayOfWeek: (item['dayOfWeek'] as num?)?.toInt() ?? 2,
                  period: (item['period'] as num?)?.toInt() ?? 1,
                  timeRange: '${item['startTime'] ?? '07:15'} - ${item['endTime'] ?? '08:00'}',
                  subjectName: (item['subjectName'] ?? 'Môn học') as String,
                  teacherName: (item['teacherName'] ?? 'Giáo viên') as String,
                  room: (item['room'] ?? 'Phòng 201') as String,
                ),
              )
              .toList();
          await _cacheService?.saveTimetable(parsed);
          return parsed;
        }
        return const [];
      } catch (_) {
        final cached = await _cacheService?.loadTimetable();
        if (cached != null && cached.isNotEmpty) return cached;
        return const [];
      }
    }

    return const [
      TimetableSlot(
        dayOfWeek: 2,
        period: 1,
        timeRange: '07:30 - 08:05',
        subjectName: 'Hoạt động trải nghiệm (Chào cờ)',
        teacherName: 'GVCN Cô Trần Thị Mai',
        room: 'Sân trường',
      ),
      TimetableSlot(
        dayOfWeek: 2,
        period: 2,
        timeRange: '08:15 - 08:50',
        subjectName: 'Toán',
        teacherName: 'Cô Trần Thị Mai',
        room: 'Phòng 5A1',
      ),
      TimetableSlot(
        dayOfWeek: 2,
        period: 3,
        timeRange: '09:10 - 09:45',
        subjectName: 'Tiếng Việt',
        teacherName: 'Cô Trần Thị Mai',
        room: 'Phòng 5A1',
      ),
      TimetableSlot(
        dayOfWeek: 2,
        period: 4,
        timeRange: '09:55 - 10:30',
        subjectName: 'Tiếng Anh',
        teacherName: 'Cô Lê Mai Anh',
        room: 'Phòng Ngoại ngữ',
      ),
      TimetableSlot(
        dayOfWeek: 2,
        period: 5,
        timeRange: '14:00 - 14:35',
        subjectName: 'Giáo dục Thể chất',
        teacherName: 'Thầy Phạm Văn Hùng',
        room: 'Sân thể chất',
      ),
      TimetableSlot(
        dayOfWeek: 2,
        period: 6,
        timeRange: '14:45 - 15:20',
        subjectName: 'Mĩ thuật',
        teacherName: 'Cô Nguyễn Thu Trang',
        room: 'Phòng 5A1',
      ),
    ];
  }

  Future<List<SubjectGrade>> fetchGrades({
    required bool isDemo,
    UserRole? role,
  }) async {
    if (!isDemo) {
      try {
        List<dynamic> rawSubjects = [];
        if (role == UserRole.student) {
          final stuRes = await _apiClient.get('/grades/my-grades');
          rawSubjects = stuRes['subjects'] as List<dynamic>? ?? [];
        } else {
          try {
            final parentRes = await _apiClient.get('/grades/my-children');
            final children = parentRes['data'] as List<dynamic>? ?? [];
            if (children.isNotEmpty) {
              final firstChild = children.first as Map<String, dynamic>;
              rawSubjects = firstChild['subjects'] as List<dynamic>? ?? [];
            }
          } catch (_) {
            final stuRes = await _apiClient.get('/grades/my-grades');
            rawSubjects = stuRes['subjects'] as List<dynamic>? ?? [];
          }
        }

        final parsed = rawSubjects.map((s) {
          final map = s as Map<String, dynamic>;
          final scores = (map['scores'] as Map<String, dynamic>?) ?? const {};
          return SubjectGrade(
            subjectName: (map['subjectName'] ?? 'Môn học').toString(),
            oral: (scores['ORAL'] ?? '—').toString(),
            quiz15: (scores['MINUTE_15'] ?? scores['MINUTE_45'] ?? '—').toString(),
            midterm: (scores['MID_TERM'] ?? '—').toString(),
            finalExam: (scores['FINAL_TERM'] ?? '—').toString(),
            average: (map['average'] as num?)?.toDouble() ?? 0.0,
            rank: (map['rank'] ?? 'Chưa xếp loại').toString(),
          );
        }).toList();
        await _cacheService?.saveGrades(parsed);
        return parsed;
      } catch (_) {
        final cached = await _cacheService?.loadGrades();
        if (cached != null && cached.isNotEmpty) return cached;
        return const [];
      }
    }

    return const [
      SubjectGrade(
        subjectName: 'Toán học',
        oral: '9.0',
        quiz15: '9.5',
        midterm: '8.5',
        finalExam: '9.0',
        average: 8.9,
        rank: 'Giỏi',
      ),
      SubjectGrade(
        subjectName: 'Ngữ văn',
        oral: '8.5',
        quiz15: '8.0',
        midterm: '8.5',
        finalExam: '8.5',
        average: 8.4,
        rank: 'Giỏi',
      ),
      SubjectGrade(
        subjectName: 'Tiếng Anh',
        oral: '9.5',
        quiz15: '9.0',
        midterm: '9.0',
        finalExam: '9.5',
        average: 9.3,
        rank: 'Giỏi',
      ),
      SubjectGrade(
        subjectName: 'Vật lý',
        oral: '8.0',
        quiz15: '8.5',
        midterm: '8.0',
        finalExam: '8.5',
        average: 8.3,
        rank: 'Giỏi',
      ),
      SubjectGrade(
        subjectName: 'Tin học',
        oral: '9.5',
        quiz15: '10',
        midterm: '9.5',
        finalExam: '9.5',
        average: 9.6,
        rank: 'Giỏi',
      ),
    ];
  }

  Future<List<AppNotification>> fetchInbox({required bool isDemo}) async {
    if (!isDemo) {
      try {
        final data = await _apiClient.get('/notifications/inbox');
        final items = data['items'] as List<dynamic>? ?? [];
        final parsed = items
            .map((e) => AppNotification.fromJson(e as Map<String, dynamic>))
            .toList();
        await _cacheService?.saveNotifications(parsed);
        return parsed;
      } catch (_) {
        final cached = await _cacheService?.loadNotifications();
        if (cached != null && cached.isNotEmpty) return cached;
        return const [];
      }
    }

    return const [
      AppNotification(
        id: 'ntf-1',
        title: 'Lịch họp Phụ huynh sơ kết Học kỳ I',
        content: 'Kính mời Quý phụ huynh tham dự buổi họp lúc 08:00 Chủ nhật 14/12/2026 tại phòng 5A1.',
        senderName: 'Ban Giám Hiệu — Trường Tiểu học Kim Đồng',
        category: 'EVENT',
        createdAt: '07/12/2026 07:30',
        isUrgent: true,
        isRead: false,
        requireAcknowledge: true,
        isAcknowledged: false,
      ),
      AppNotification(
        id: 'ntf-2',
        title: 'Nhắc lịch ôn tập cuối kỳ môn Toán lớp 5A1',
        content: 'Các em hoàn thành bộ đề cương Chương III trước thứ Năm để thầy chữa bài trên lớp.',
        senderName: 'GVCN Cô Trần Thị Mai',
        category: 'ACADEMIC',
        createdAt: '06/12/2026 16:45',
        isUrgent: false,
        isRead: false,
      ),
      AppNotification(
        id: 'ntf-3',
        title: 'Kế hoạch tham quan trải nghiệm Khối 5',
        content: 'Chương trình trải nghiệm STEM & Hướng nghiệp khởi hành lúc 07:00 thứ Bảy tại sân trường.',
        senderName: 'Ban Giám Hiệu — Trường Tiểu học Kim Đồng',
        category: 'GENERAL',
        createdAt: '05/12/2026 10:15',
        isUrgent: false,
        isRead: true,
      ),
    ];
  }

  Future<void> markNotificationRead(String id, {required bool isDemo}) async {
    if (isDemo) return;
    try {
      await _apiClient.patch('/notifications/$id/read');
    } catch (_) {
      // ignore offline
    }
  }

  /// Xác nhận "Tôi đã đọc và xác nhận" cho thông báo quan trọng (`PATCH /notifications/:id/acknowledge`).
  Future<bool> acknowledgeNotification(String id, {required bool isDemo}) async {
    if (isDemo) return true;
    try {
      await _apiClient.patch('/notifications/$id/acknowledge');
      return true;
    } catch (_) {
      return false;
    }
  }

  // ==================== PARENT PORTAL EXPANSION (DEC 2026) ====================

  final List<ConsentItem> _demoConsents = [
    const ConsentItem(
      formId: 'demo-consent-1',
      studentId: 'demo-student-1',
      studentName: 'Trần Minh Khang',
      className: '5A1',
      title: 'Phiếu đồng ý tham quan Bảo tàng Thiên nhiên & Trải nghiệm STEM',
      description:
          'Nhà trường tổ chức cho học sinh Khối 5 đi tham quan trải nghiệm STEM ngày 28/12/2026. Có xe đưa đón và giáo viên phụ trách.',
      categoryLabel: 'Dã ngoại / Tham quan',
      deadline: '2026-12-27',
      isExpired: false,
      status: 'OPEN',
      creatorName: 'Cô Trần Thị Mai',
    ),
  ];

  final List<MedicationRequestItem> _demoMedications = [
    const MedicationRequestItem(
      id: 'demo-med-1',
      studentId: 'demo-student-1',
      studentName: 'Trần Minh Khang',
      className: '5A1',
      medicineName: 'Siro ho thảo dược Prospan',
      dosage: '5ml sau bữa trưa bán trú',
      scheduleTimes: ['Sau ăn trưa (11:30)'],
      startDate: '2026-12-24',
      endDate: '2026-12-26',
      prescriptionImageUrl:
          'https://placehold.co/600x400/eff6ff/1d4ed8?text=Don+thuoc+bac+si',
      allergyNotes: 'Không dị ứng thuốc',
      status: 'PENDING_NURSE',
      logs: [],
    ),
  ];

  final Set<String> _demoCutDates = {};
  List<String> _demoAllergens = ['Hải sản / Cá'];
  String _demoOtherAllergy = '';
  String _demoSubstituteNote = 'Xin đổi cá sang thịt nạc băm';

  /// Danh sách việc cần làm hôm nay (`GET /parent/today`).
  Future<List<ParentActionItem>> fetchParentTodayActions({
    String? studentId,
    required bool isDemo,
  }) async {
    if (isDemo) {
      return const [
        ParentActionItem(
          id: 'demo-act-1',
          type: 'CONSENT',
          severity: 'MEDIUM',
          title: 'Ký phiếu đồng ý: Tham quan Bảo tàng & STEM',
          subtitle: 'Hạn phản hồi 27/12/2026 — Chưa có xác nhận.',
          route: '/consents',
          ctaLabel: 'Phản hồi ngay',
        ),
        ParentActionItem(
          id: 'demo-act-2',
          type: 'TUITION',
          severity: 'HIGH',
          title: 'Khoản thu Tháng 12/2026: 1.450.000đ',
          subtitle: 'Hạn đóng 25/12/2026 · Quét VietQR đối soát tự động.',
          route: '/tuition',
          ctaLabel: 'Xem & Quét QR',
        ),
        ParentActionItem(
          id: 'demo-act-3',
          type: 'ACK_NOTIFICATION',
          severity: 'HIGH',
          title: 'Xác nhận đã đọc: Lịch họp Phụ huynh HK I',
          subtitle: 'Ban Giám Hiệu yêu cầu xác nhận đã tiếp nhận thông tin.',
          route: '/notifications',
          ctaLabel: 'Đọc & Xác nhận',
        ),
      ];
    }
    try {
      final query = studentId != null && studentId.isNotEmpty ? '?studentId=$studentId' : '';
      final data = await _apiClient.get('/parent/today$query');
      final raw = data['actionItems'] as List<dynamic>? ?? [];
      return raw
          .map((e) => ParentActionItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return const [];
    }
  }

  /// Tóm tắt tuần (`GET /parent/weekly-digest`).
  Future<WeeklyDigestData> fetchWeeklyDigest({
    String? studentId,
    String? weekStart,
    required bool isDemo,
  }) async {
    if (isDemo) {
      return const WeeklyDigestData(
        weekLabel: '21/12/2026 – 27/12/2026',
        weekStart: '2026-12-21',
        weekEnd: '2026-12-27',
        studentName: 'Trần Minh Khang',
        className: '5A1',
        attendanceRatePercent: 100,
        presentCount: 5,
        totalSessions: 5,
        excusedCount: 0,
        unexcusedCount: 0,
        lateCount: 0,
        homeworkCompleted: 4,
        homeworkTotal: 5,
        grades: [
          WeeklyDigestGrade(
            subjectName: 'Toán',
            assessmentLabel: 'Kiểm tra thường xuyên',
            score: 9.5,
            comment: 'Con tính toán cẩn thận, hăng hái phát biểu.',
          ),
          WeeklyDigestGrade(
            subjectName: 'Tiếng Việt',
            assessmentLabel: 'Tập làm văn',
            score: 9.0,
            comment: 'Bài viết giàu cảm xúc, chữ viết sạch đẹp.',
          ),
        ],
        teacherComments: [
          WeeklyDigestComment(
            source: 'GVCN Cô Trần Thị Mai',
            text: 'Tuần này Khang đi học đầy đủ, tích cực hỗ trợ các bạn trong nhóm STEM.',
          ),
        ],
        templateSummary:
            'BẢN TÓM TẮT TUẦN (21/12/2026 – 27/12/2026) — Học sinh: Trần Minh Khang (Lớp 5A1)\n'
            '• Chuyên cần: Có mặt 5/5 buổi (100%), không nghỉ, không đi muộn.\n'
            '• Điểm số mới: 2 đầu điểm mới (Toán 9.5, Tiếng Việt 9.0).\n'
            '• Bài tập về nhà: Hoàn thành 4/5 bài tập trong tuần.',
      );
    }
    final params = <String>[];
    if (studentId != null && studentId.isNotEmpty) params.add('studentId=$studentId');
    if (weekStart != null && weekStart.isNotEmpty) params.add('weekStart=$weekStart');
    final qs = params.isNotEmpty ? '?${params.join('&')}' : '';
    final data = await _apiClient.get('/parent/weekly-digest$qs');
    return WeeklyDigestData.fromJson(data);
  }

  /// Phiếu đồng ý điện tử của con (`GET /consents/my-children`).
  Future<List<ConsentItem>> fetchMyConsents({required bool isDemo}) async {
    if (isDemo) return List<ConsentItem>.unmodifiable(_demoConsents);
    try {
      final res = await _apiClient.get('/consents/my-children');
      final list = res['data'] as List<dynamic>? ?? [];
      return list
          .map((e) => ConsentItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<bool> respondConsent({
    required String formId,
    required String studentId,
    required String decision,
    String? note,
    required bool isDemo,
  }) async {
    if (isDemo) {
      for (var i = 0; i < _demoConsents.length; i++) {
        if (_demoConsents[i].formId == formId && _demoConsents[i].studentId == studentId) {
          _demoConsents[i] = _demoConsents[i].copyWith(
            decision: decision,
            responseNote: note,
            respondedAt: DateTime.now().toIso8601String().substring(0, 10),
          );
        }
      }
      return true;
    }
    await _apiClient.post(
      '/consents/$formId/respond',
      body: {
        'studentId': studentId,
        'decision': decision,
        if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
      },
    );
    return true;
  }

  /// Học phí & Khoản thu của con kèm VietQR (`GET /tuition/my-children`).
  /// TUYỆT ĐỐI KHÔNG cho phép Phụ huynh tự xác nhận đã thanh toán.
  Future<List<TuitionInvoiceItem>> fetchMyTuition({required bool isDemo}) async {
    if (isDemo) {
      return const [
        TuitionInvoiceItem(
          id: 'demo-inv-1',
          invoiceCode: 'CLS2612501A',
          title: 'Học phí & Bán trú Tháng 12/2026',
          studentId: 'demo-student-1',
          studentName: 'Trần Minh Khang',
          className: '5A1',
          totalAmount: 1450000,
          paidAmount: 0,
          remainingAmount: 1450000,
          dueDate: '2026-12-25',
          status: 'UNPAID',
          items: [
            TuitionLineItem(name: 'Tiền ăn bán trú (22 buổi x 35.000đ)', amount: 770000),
            TuitionLineItem(name: 'Chăm sóc bán trú & cơ sở vật chất', amount: 350000),
            TuitionLineItem(name: 'Tiếng Anh tăng cường & Kỹ năng sống', amount: 330000),
          ],
          payments: [],
          vietQr: VietQrInfo(
            bankBin: '970422',
            bankName: 'MB Bank',
            accountNo: '098765432100',
            accountName: 'TRUONG TIEU HOC KIM DONG',
            transferContent: 'CLS2612501A',
            amount: 1450000,
            qrImageUrl:
                'https://img.vietqr.io/image/970422-098765432100-compact2.png?amount=1450000&addInfo=CLS2612501A&accountName=TRUONG%20TIEU%20HOC%20KIM%20DONG',
          ),
        ),
        TuitionInvoiceItem(
          id: 'demo-inv-2',
          invoiceCode: 'CLS2611501A',
          title: 'Học phí & Bán trú Tháng 11/2026',
          studentId: 'demo-student-1',
          studentName: 'Trần Minh Khang',
          className: '5A1',
          totalAmount: 1380000,
          paidAmount: 1380000,
          remainingAmount: 0,
          dueDate: '2026-11-25',
          status: 'PAID',
          items: [
            TuitionLineItem(name: 'Tiền ăn bán trú (20 buổi x 35.000đ)', amount: 700000),
            TuitionLineItem(name: 'Chăm sóc bán trú & Tiếng Anh tăng cường', amount: 680000),
          ],
          payments: [
            TuitionPaymentItem(
              id: 'demo-pay-1',
              amount: 1380000,
              method: 'BANK_WEBHOOK',
              provider: 'SePay',
              externalTxId: 'FT26325009182',
              paidAt: '2026-11-20',
            ),
          ],
        ),
      ];
    }
    try {
      final res = await _apiClient.get('/tuition/my-children');
      final list = res['data'] as List<dynamic>? ?? [];
      return list
          .map((e) => TuitionInvoiceItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return const [];
    }
  }

  /// Danh sách phiếu dặn thuốc theo vai trò (`GET /medications/my-children` hoặc `/medications/inbox`).
  Future<List<MedicationRequestItem>> fetchMedications({
    required UserRole role,
    required bool isDemo,
  }) async {
    if (isDemo) return List<MedicationRequestItem>.unmodifiable(_demoMedications);
    try {
      final path = role == UserRole.parent ? '/medications/my-children' : '/medications/inbox';
      final res = await _apiClient.get(path);
      final list = res['data'] as List<dynamic>? ?? [];
      return list
          .map((e) => MedicationRequestItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return const [];
    }
  }

  /// Phụ huynh gửi phiếu dặn thuốc (Bắt buộc có ngày bắt đầu, ngày kết thúc & ảnh đơn thuốc).
  Future<void> submitMedicationRequest({
    required String studentId,
    required String medicineName,
    required String dosage,
    required List<String> scheduleTimes,
    required String startDate,
    required String endDate,
    required String prescriptionImageUrl,
    String? allergyNotes,
    required bool isDemo,
  }) async {
    if (isDemo) {
      _demoMedications.insert(
        0,
        MedicationRequestItem(
          id: 'demo-med-${DateTime.now().millisecondsSinceEpoch}',
          studentId: studentId,
          studentName: 'Trần Minh Khang',
          className: '5A1',
          medicineName: medicineName.trim(),
          dosage: dosage.trim(),
          scheduleTimes: scheduleTimes,
          startDate: startDate,
          endDate: endDate,
          prescriptionImageUrl: prescriptionImageUrl.trim(),
          allergyNotes: allergyNotes?.trim(),
          status: 'PENDING_NURSE',
          logs: const [],
        ),
      );
      return;
    }
    await _apiClient.post(
      '/medications',
      body: {
        'studentId': studentId,
        'medicineName': medicineName.trim(),
        'dosage': dosage.trim(),
        'scheduleTimes': scheduleTimes,
        'startDate': startDate,
        'endDate': endDate,
        'prescriptionImageUrl': prescriptionImageUrl.trim(),
        if (allergyNotes != null && allergyNotes.trim().isNotEmpty)
          'allergyNotes': allergyNotes.trim(),
      },
    );
  }

  /// Y tế trường / BGH phê duyệt hoặc từ chối đơn thuốc (`PATCH /medications/:id/review`).
  Future<void> reviewMedication({
    required String id,
    required bool approve,
    String? nurseNote,
    required bool isDemo,
  }) async {
    if (isDemo) {
      for (var i = 0; i < _demoMedications.length; i++) {
        final m = _demoMedications[i];
        if (m.id == id) {
          _demoMedications[i] = MedicationRequestItem(
            id: m.id,
            studentId: m.studentId,
            studentName: m.studentName,
            className: m.className,
            medicineName: m.medicineName,
            dosage: m.dosage,
            scheduleTimes: m.scheduleTimes,
            startDate: m.startDate,
            endDate: m.endDate,
            prescriptionImageUrl: m.prescriptionImageUrl,
            status: approve ? 'APPROVED' : 'REJECTED',
            logs: m.logs,
            allergyNotes: m.allergyNotes,
            reviewerName: 'Cô Nguyễn Thị Hạnh (Y tế)',
            nurseNote: nurseNote,
          );
        }
      }
      return;
    }
    await _apiClient.patch(
      '/medications/$id/review',
      body: {
        'status': approve ? 'APPROVED' : 'REJECTED',
        if (nurseNote != null && nurseNote.trim().isNotEmpty) 'nurseNote': nurseNote.trim(),
      },
    );
  }

  /// Y tế trường / GVCN ghi nhận đã cho con uống thuốc (`POST /medications/:id/logs`).
  Future<void> logMedicationAdministered({
    required String requestId,
    required String administeredDate,
    required String timeSlot,
    String? note,
    required bool isDemo,
  }) async {
    if (isDemo) return;
    await _apiClient.post(
      '/medications/$requestId/logs',
      body: {
        'administeredDate': administeredDate,
        'timeSlot': timeSlot,
        'status': 'GIVEN',
        if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
      },
    );
  }

  /// Thực đơn bán trú tuần + cắt cơm + dị ứng (`GET /meals/weekly`).
  Future<WeeklyMealsData> fetchWeeklyMeals({required bool isDemo}) async {
    if (isDemo) {
      final now = DateTime.now();
      final monday = now.subtract(Duration(days: now.weekday - 1));
      String fmt(DateTime d) =>
          '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
      final todayStr = fmt(now);
      final menu = [
        MealMenuDay(
          dayOfWeek: 2,
          dayLabel: 'Thứ 2',
          dateStr: fmt(monday),
          lunchMain: 'Gà kho gừng',
          lunchSide: 'Đậu phụ sốt cà chua',
          lunchSoup: 'Canh rau cải thịt băm',
          fruit: 'Chuối tiêu',
          afternoonSnack: 'Sữa tươi TH True Milk (14:35)',
          allergenTags: const ['Sữa bò'],
          isToday: fmt(monday) == todayStr,
          isPast: fmt(monday).compareTo(todayStr) < 0,
          canModify: fmt(monday).compareTo(todayStr) >= 0,
        ),
        MealMenuDay(
          dayOfWeek: 3,
          dayLabel: 'Thứ 3',
          dateStr: fmt(monday.add(const Duration(days: 1))),
          lunchMain: 'Cá thu sốt cà chua (lọc xương kỹ)',
          lunchSide: 'Trứng rán ngải cứu',
          lunchSoup: 'Canh bí đỏ hầm xương',
          fruit: 'Dưa hấu',
          afternoonSnack: 'Sữa chua nha đam (14:35)',
          allergenTags: const ['Hải sản / Cá', 'Trứng', 'Sữa bò'],
          isToday: fmt(monday.add(const Duration(days: 1))) == todayStr,
          isPast: fmt(monday.add(const Duration(days: 1))).compareTo(todayStr) < 0,
          canModify: fmt(monday.add(const Duration(days: 1))).compareTo(todayStr) >= 0,
        ),
        MealMenuDay(
          dayOfWeek: 4,
          dayLabel: 'Thứ 4',
          dateStr: fmt(monday.add(const Duration(days: 2))),
          lunchMain: 'Bò hầm khoai tây cà rốt',
          lunchSide: 'Su su xào tỏi',
          lunchSoup: 'Canh mồng tơi tôm khô',
          fruit: 'Cam sành',
          afternoonSnack: 'Bánh bông lan + Sữa đậu nành (14:35)',
          allergenTags: const ['Hải sản / Cá', 'Trứng', 'Đậu nành'],
          isToday: fmt(monday.add(const Duration(days: 2))) == todayStr,
          isPast: fmt(monday.add(const Duration(days: 2))).compareTo(todayStr) < 0,
          canModify: fmt(monday.add(const Duration(days: 2))).compareTo(todayStr) >= 0,
        ),
        MealMenuDay(
          dayOfWeek: 5,
          dayLabel: 'Thứ 5',
          dateStr: fmt(monday.add(const Duration(days: 3))),
          lunchMain: 'Tôm rim thịt ba chỉ',
          lunchSide: 'Bắp cải luộc',
          lunchSoup: 'Canh chua cá lóc lọc xương',
          fruit: 'Táo đỏ',
          afternoonSnack: 'Cháo thịt bằm cà rốt (14:35)',
          allergenTags: const ['Hải sản / Cá'],
          isToday: fmt(monday.add(const Duration(days: 3))) == todayStr,
          isPast: fmt(monday.add(const Duration(days: 3))).compareTo(todayStr) < 0,
          canModify: fmt(monday.add(const Duration(days: 3))).compareTo(todayStr) >= 0,
        ),
        MealMenuDay(
          dayOfWeek: 6,
          dayLabel: 'Thứ 6',
          dateStr: fmt(monday.add(const Duration(days: 4))),
          lunchMain: 'Sườn xào chua ngọt',
          lunchSide: 'Đậu cô ve xào thịt',
          lunchSoup: 'Canh rau ngót thịt băm',
          fruit: 'Ổi ngọt',
          afternoonSnack: 'Sữa tươi + Bánh quy bơ (14:35)',
          allergenTags: const ['Sữa bò', 'Gluten / Lúa mì'],
          isToday: fmt(monday.add(const Duration(days: 4))) == todayStr,
          isPast: fmt(monday.add(const Duration(days: 4))).compareTo(todayStr) < 0,
          canModify: fmt(monday.add(const Duration(days: 4))).compareTo(todayStr) >= 0,
        ),
      ];
      final cuts = _demoCutDates
          .map((d) => MealCutItem(id: 'cut-$d', mealDate: d, refundAmount: 35000))
          .toList();
      return WeeklyMealsData(
        mealPricePerDay: 35000,
        cutoffLabel: '08:00',
        isPastCutoffToday: now.hour >= 8,
        menu: menu,
        children: [
          ChildMealsData(
            studentId: 'demo-student-1',
            fullName: 'Trần Minh Khang',
            className: '5A1',
            cuts: cuts,
            monthCutCount: cuts.length,
            monthRefundAmount: cuts.length * 35000,
            allergens: List<String>.from(_demoAllergens),
            otherAllergy: _demoOtherAllergy,
            substituteNote: _demoSubstituteNote,
          ),
        ],
      );
    }
    final data = await _apiClient.get('/meals/weekly');
    return WeeklyMealsData.fromJson(data);
  }

  Future<void> requestMealCut({
    required String studentId,
    required String mealDate,
    String? reason,
    required bool isDemo,
  }) async {
    if (isDemo) {
      _demoCutDates.add(mealDate);
      return;
    }
    await _apiClient.post(
      '/meals/cut',
      body: {
        'studentId': studentId,
        'mealDate': mealDate,
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      },
    );
  }

  Future<void> cancelMealCut({
    required String cutId,
    required String mealDate,
    required bool isDemo,
  }) async {
    if (isDemo) {
      _demoCutDates.remove(mealDate);
      return;
    }
    await _apiClient.delete('/meals/cut/$cutId');
  }

  Future<void> updateDietaryProfile({
    required String studentId,
    required List<String> allergens,
    required String otherAllergy,
    required String substituteNote,
    required bool isDemo,
  }) async {
    if (isDemo) {
      _demoAllergens = List<String>.from(allergens);
      _demoOtherAllergy = otherAllergy;
      _demoSubstituteNote = substituteNote;
      return;
    }
    await _apiClient.put(
      '/meals/allergy/$studentId',
      body: {
        'allergens': allergens,
        'otherAllergy': otherAllergy.trim(),
        'substituteNote': substituteNote.trim(),
      },
    );
  }

  /// Lấy toàn bộ Thời khóa biểu Sáng – Chiều (cả tuần) của 1 học sinh (`GET /timetable/my-schedule?studentId=...`).
  Future<List<TimetableSlot>> fetchFullTimetable({
    String? studentId,
    required bool isDemo,
  }) async {
    if (isDemo) {
      return fetchTodayTimetable(isDemo: true);
    }
    try {
      final qs = studentId != null && studentId.isNotEmpty ? '?studentId=$studentId' : '';
      final data = await _apiClient.get('/timetable/my-schedule$qs');
      final raw = data['slots'] as List<dynamic>? ?? [];
      return raw.map((e) => TimetableSlot.fromJson(e as Map<String, dynamic>)).toList();
    } catch (_) {
      return const [];
    }
  }

  /// Lấy checklist đồ dùng GVCN dặn thêm cho lớp (`GET /timetable/class/:classId/checklist`).
  Future<List<ClassChecklistItemData>> fetchClassChecklist({
    required String classId,
    required bool isDemo,
  }) async {
    if (isDemo) {
      return const [
        ClassChecklistItemData(
          id: 'demo-chk-1',
          dayOfWeek: 3,
          title: 'Mang thước kẻ 30cm & giấy màu thủ công',
          note: 'Phục vụ tiết Thực hành Toán & Công nghệ chiều Thứ 3',
          createdByName: 'Cô Trần Thị Mai',
        ),
      ];
    }
    if (classId.isEmpty) return const [];
    try {
      final data = await _apiClient.get('/timetable/class/$classId/checklist');
      final raw = data['items'] as List<dynamic>? ?? [];
      return raw
          .map((e) => ClassChecklistItemData.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<List<LeaveRequestItem>> fetchLeaveRequests({required bool isDemo}) async {
    if (!isDemo) {
      try {
        final res = await _apiClient.get('/leave-requests/my-children');
        final rawList = res['data'] as List<dynamic>? ?? [];
        final parsed = rawList.map((e) {
          final map = e as Map<String, dynamic>;
          final st = (map['status'] ?? 'PENDING').toString().toUpperCase();
          final parsedStatus = st == 'APPROVED'
              ? LeaveRequestStatus.approved
              : st == 'REJECTED'
                  ? LeaveRequestStatus.rejected
                  : LeaveRequestStatus.pending;
          return LeaveRequestItem(
            id: (map['id'] ?? '').toString(),
            fromDate: (map['fromDate'] ?? '').toString(),
            toDate: (map['toDate'] ?? '').toString(),
            reason: (map['reason'] ?? '').toString(),
            status: parsedStatus,
            reviewNote: map['reviewNote']?.toString(),
          );
        }).toList();
        await _cacheService?.saveLeaveRequests(parsed);
        return parsed;
      } catch (_) {
        final cached = await _cacheService?.loadLeaveRequests();
        if (cached != null && cached.isNotEmpty) return cached;
      }
    }
    return List<LeaveRequestItem>.unmodifiable(_demoLeaves);
  }

  Future<LeaveRequestItem> submitLeaveRequest({
    required String fromDate,
    required String toDate,
    required String reason,
    required bool isDemo,
    String? studentId,
  }) async {
    if (!isDemo) {
      String? resolvedStudentId = studentId;
      if (resolvedStudentId == null || resolvedStudentId.isEmpty) {
        try {
          final me = await _apiClient.get('/auth/me');
          final children = me['children'] as List<dynamic>? ?? [];
          if (children.isNotEmpty) {
            resolvedStudentId = (children.first as Map<String, dynamic>)['id']?.toString();
          }
        } catch (_) {}
      }
      if (resolvedStudentId != null && resolvedStudentId.isNotEmpty) {
        final res = await _apiClient.post(
          '/leave-requests',
          body: {
            'studentId': resolvedStudentId,
            'fromDate': _toIsoDate(fromDate),
            'toDate': _toIsoDate(toDate),
            'reason': reason.trim(),
          },
        );
        return LeaveRequestItem(
          id: (res['id'] ?? 'lv-${DateTime.now().millisecondsSinceEpoch}').toString(),
          fromDate: (res['fromDate'] ?? fromDate).toString(),
          toDate: (res['toDate'] ?? toDate).toString(),
          reason: (res['reason'] ?? reason.trim()).toString(),
          status: LeaveRequestStatus.pending,
        );
      }
    }
    final item = LeaveRequestItem(
      id: 'lv-${DateTime.now().millisecondsSinceEpoch}',
      fromDate: fromDate,
      toDate: toDate,
      reason: reason.trim(),
      status: LeaveRequestStatus.pending,
    );
    _demoLeaves.insert(0, item);
    return item;
  }

  static String _toIsoDate(String input) {
    final trimmed = input.trim();
    final dmy = RegExp(r'^(\d{2})/(\d{2})/(\d{4})$').firstMatch(trimmed);
    if (dmy != null) {
      return '${dmy.group(3)}-${dmy.group(2)}-${dmy.group(1)}';
    }
    return trimmed;
  }

  Future<List<FeedPostItem>> fetchFeedPosts({required bool isDemo}) async {
    if (!isDemo) {
      try {
        final res = await _apiClient.get('/feed');
        final rawItems = res['items'] as List<dynamic>? ?? [];
        final mapped = rawItems.map((e) {
          final map = e as Map<String, dynamic>;
          final tags = map['tags'] as List<dynamic>? ?? const ['Sự kiện'];
          return FeedPostItem(
            id: (map['id'] ?? '').toString(),
            title: (map['title'] ?? '').toString(),
            content: (map['content'] ?? '').toString(),
            authorName: (map['authorName'] ?? 'Nhà trường').toString(),
            tag: tags.isNotEmpty ? tags.first.toString() : 'Sự kiện',
            createdAt: (map['createdAt'] ?? '').toString(),
            pinned: map['pinned'] == true,
            likes: (map['likeCount'] as num?)?.toInt() ?? 0,
            likedByMe: map['likedByMe'] == true,
          );
        }).toList();
        _demoFeed
          ..clear()
          ..addAll(mapped);
        await _cacheService?.saveFeedPosts(mapped);
        return List<FeedPostItem>.unmodifiable(_demoFeed);
      } catch (_) {
        final cached = await _cacheService?.loadFeedPosts();
        if (cached != null && cached.isNotEmpty) return cached;
      }
    }
    return List<FeedPostItem>.unmodifiable(_demoFeed);
  }

  List<FeedPostItem> toggleFeedLike(String postId, {bool isDemo = true}) {
    if (!isDemo) {
      _apiClient.post('/feed/$postId/like', body: const {}).ignore();
    }
    for (var i = 0; i < _demoFeed.length; i++) {
      final post = _demoFeed[i];
      if (post.id == postId) {
        final liked = !post.likedByMe;
        _demoFeed[i] = post.copyWith(
          likedByMe: liked,
          likes: liked ? post.likes + 1 : (post.likes > 0 ? post.likes - 1 : 0),
        );
      }
    }
    return List<FeedPostItem>.unmodifiable(_demoFeed);
  }

  /// Lấy danh sách phòng chat hợp lệ của người dùng (`GET /chat/rooms`).
  Future<List<ChatRoomSummary>> fetchChatRooms({required bool isDemo}) async {
    if (!isDemo) {
      try {
        final res = await _apiClient.get('/chat/rooms');
        final raw = (res['rooms'] ?? res['data'] ?? res['items']) as List<dynamic>? ?? [];
        if (raw.isNotEmpty) {
          return raw
              .map((e) => ChatRoomSummary.fromJson(e as Map<String, dynamic>))
              .toList();
        }
      } catch (_) {
        // fallback empty or cache
      }
      return const [];
    }
    return const [
      ChatRoomSummary(
        roomKey: 'dm:teacherA_parentB',
        name: 'GVCN Cô Trần Thị Mai (1-1)',
        subtitle: 'Trao đổi riêng GV - Phụ huynh',
        roomType: 'DIRECT',
      ),
      ChatRoomSummary(
        roomKey: 'class:5A1',
        name: 'Nhóm Lớp 5A1',
        subtitle: 'Kênh chung lớp học',
        roomType: 'CLASS',
      ),
    ];
  }

  Future<List<ChatMessageItem>> fetchChatMessages(
    String roomKey, {
    required bool isDemo,
  }) async {
    if (!isDemo) {
      try {
        final encodedKey = Uri.encodeComponent(roomKey);
        final res = await _apiClient.get('/chat/rooms/$encodedKey/messages');
        final rawMsgs = res['messages'] as List<dynamic>? ?? [];
        final parsed = rawMsgs.map((e) {
          final map = e as Map<String, dynamic>;
          return ChatMessageItem(
            id: (map['id'] ?? '').toString(),
            roomKey: (map['roomKey'] ?? roomKey).toString(),
            senderName: (map['senderName'] ?? 'Thành viên').toString(),
            isMe: map['isMe'] == true,
            content: (map['content'] ?? '').toString(),
            createdAt: (map['createdAt'] ?? '').toString(),
          );
        }).toList();
        await _cacheService?.saveChatMessages(roomKey, parsed);
        return parsed;
      } catch (_) {
        final cached = await _cacheService?.loadChatMessages(roomKey);
        if (cached != null && cached.isNotEmpty) return cached;
      }
    }
    return List<ChatMessageItem>.unmodifiable(_demoChats[roomKey] ?? const []);
  }

  Future<List<ChatMessageItem>> sendChatMessage({
    required String roomKey,
    required String senderName,
    required String content,
    required bool isDemo,
  }) async {
    if (!isDemo) {
      try {
        await _apiClient.post(
          '/chat/rooms/${Uri.encodeComponent(roomKey)}/messages',
          body: {'content': content.trim()},
        );
        return await fetchChatMessages(roomKey, isDemo: false);
      } catch (_) {
        // fallback local append
      }
    }
    final now = DateTime.now();
    final timeStr =
        '${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}';
    final msg = ChatMessageItem(
      id: 'm-${now.millisecondsSinceEpoch}',
      roomKey: roomKey,
      senderName: senderName,
      isMe: true,
      content: content.trim(),
      createdAt: timeStr,
    );
    final list = _demoChats.putIfAbsent(roomKey, () => []);
    list.add(msg);
    return List<ChatMessageItem>.unmodifiable(list);
  }

  /// Gọi Trợ lý AI Hybrid RAG (`POST /api/v1/rag/ask`) theo đúng phân quyền JWT.
  Future<Map<String, dynamic>> askAiAssistant({
    required String question,
    required bool isDemo,
  }) async {
    if (!isDemo) {
      final res = await _apiClient.post(
        '/rag/ask',
        body: {'question': question.trim(), 'topK': 6},
      );
      return res;
    }

    return {
      'answer':
          'Chế độ Demo: Bạn hãy đăng nhập tài khoản DB thật (Phụ huynh 0900000004 hoặc Học sinh 0900000005, mật khẩu Password@123) để Trợ lý AI Classo truy xuất trực tiếp bảng điểm, chuyên cần và 7 bộ quy chế pgvector từ PostgreSQL!',
      'grounded': true,
      'model': 'demo-mode',
      'toolsUsed': const [],
      'citations': const [],
    };
  }
}
