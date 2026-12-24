enum AttendanceStatus {
  present,
  excusedAbsence,
  unexcusedAbsence,
  late;

  static AttendanceStatus fromApi(String? raw) {
    switch (raw?.toUpperCase()) {
      case 'EXCUSED_ABSENCE':
        return AttendanceStatus.excusedAbsence;
      case 'UNEXCUSED_ABSENCE':
        return AttendanceStatus.unexcusedAbsence;
      case 'LATE':
        return AttendanceStatus.late;
      case 'PRESENT':
      default:
        return AttendanceStatus.present;
    }
  }

  String get label {
    switch (this) {
      case AttendanceStatus.present:
        return 'Có mặt';
      case AttendanceStatus.excusedAbsence:
        return 'Vắng có phép';
      case AttendanceStatus.unexcusedAbsence:
        return 'Vắng không phép';
      case AttendanceStatus.late:
        return 'Đi muộn';
    }
  }
}

class SubjectGrade {
  const SubjectGrade({
    required this.subjectName,
    required this.oral,
    required this.quiz15,
    required this.midterm,
    required this.finalExam,
    required this.average,
    required this.rank,
  });

  final String subjectName;
  final String oral;
  final String quiz15;
  final String midterm;
  final String finalExam;
  final double average;
  final String rank;

  factory SubjectGrade.fromJson(Map<String, dynamic> json) {
    return SubjectGrade(
      subjectName: (json['subjectName'] ?? 'Môn học') as String,
      oral: (json['oral'] ?? '-') as String,
      quiz15: (json['quiz15'] ?? '-') as String,
      midterm: (json['midterm'] ?? '-') as String,
      finalExam: (json['finalExam'] ?? '-') as String,
      average: (json['average'] as num?)?.toDouble() ?? 0.0,
      rank: (json['rank'] ?? 'Khá') as String,
    );
  }

  Map<String, dynamic> toJson() => {
        'subjectName': subjectName,
        'oral': oral,
        'quiz15': quiz15,
        'midterm': midterm,
        'finalExam': finalExam,
        'average': average,
        'rank': rank,
      };
}

class TimetableSlot {
  const TimetableSlot({
    this.dayOfWeek = 2,
    required this.period,
    required this.timeRange,
    required this.subjectName,
    required this.teacherName,
    required this.room,
  });

  final int dayOfWeek;
  final int period;
  final String timeRange;
  final String subjectName;
  final String teacherName;
  final String room;

  bool get isAfternoon => period >= 5;

  factory TimetableSlot.fromJson(Map<String, dynamic> json) {
    final start = json['startTime']?.toString();
    final end = json['endTime']?.toString();
    final computedRange = (start != null && end != null)
        ? '$start - $end'
        : (json['timeRange'] ?? '07:15 - 08:00').toString();
    return TimetableSlot(
      dayOfWeek: (json['dayOfWeek'] as num?)?.toInt() ?? 2,
      period: (json['period'] as num?)?.toInt() ?? 1,
      timeRange: computedRange,
      subjectName: (json['subjectName'] ?? 'Môn học').toString(),
      teacherName: (json['teacherName'] ?? 'Giáo viên').toString(),
      room: (json['room'] ?? 'Phòng 201').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'dayOfWeek': dayOfWeek,
        'period': period,
        'timeRange': timeRange,
        'subjectName': subjectName,
        'teacherName': teacherName,
        'room': room,
      };
}

class AppNotification {
  const AppNotification({
    required this.id,
    required this.title,
    required this.content,
    required this.senderName,
    required this.category,
    required this.createdAt,
    required this.isUrgent,
    required this.isRead,
    this.requireAcknowledge = false,
    this.isAcknowledged = false,
    this.acknowledgedAt,
  });

  final String id;
  final String title;
  final String content;
  final String senderName;
  final String category;
  final String createdAt;
  final bool isUrgent;
  final bool isRead;
  final bool requireAcknowledge;
  final bool isAcknowledged;
  final String? acknowledgedAt;

  factory AppNotification.fromJson(Map<String, dynamic> json) {
    return AppNotification(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      content: (json['content'] ?? '').toString(),
      senderName: (json['senderName'] ?? 'Nhà trường').toString(),
      category: (json['category'] ?? 'GENERAL').toString(),
      createdAt: (json['createdAt'] ?? '').toString(),
      isUrgent: json['priority'] == 'URGENT' || json['category'] == 'URGENT',
      isRead: json['isRead'] == true,
      requireAcknowledge: json['requireAcknowledge'] == true,
      isAcknowledged: json['isAcknowledged'] == true,
      acknowledgedAt: json['acknowledgedAt']?.toString(),
    );
  }

  AppNotification copyWith({
    bool? isRead,
    bool? isAcknowledged,
    String? acknowledgedAt,
  }) {
    return AppNotification(
      id: id,
      title: title,
      content: content,
      senderName: senderName,
      category: category,
      createdAt: createdAt,
      isUrgent: isUrgent,
      isRead: isRead ?? this.isRead,
      requireAcknowledge: requireAcknowledge,
      isAcknowledged: isAcknowledged ?? this.isAcknowledged,
      acknowledgedAt: acknowledgedAt ?? this.acknowledgedAt,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'content': content,
        'senderName': senderName,
        'category': category,
        'createdAt': createdAt,
        'priority': isUrgent ? 'URGENT' : 'NORMAL',
        'isRead': isRead,
        'requireAcknowledge': requireAcknowledge,
        'isAcknowledged': isAcknowledged,
        'acknowledgedAt': acknowledgedAt,
      };
}

enum LeaveRequestStatus {
  pending,
  approved,
  rejected;

  String get label {
    switch (this) {
      case LeaveRequestStatus.pending:
        return 'Chờ duyệt';
      case LeaveRequestStatus.approved:
        return 'Đã duyệt';
      case LeaveRequestStatus.rejected:
        return 'Từ chối';
    }
  }
}

class LeaveRequestItem {
  const LeaveRequestItem({
    required this.id,
    required this.fromDate,
    required this.toDate,
    required this.reason,
    required this.status,
    this.reviewNote,
  });

  final String id;
  final String fromDate;
  final String toDate;
  final String reason;
  final LeaveRequestStatus status;
  final String? reviewNote;

  factory LeaveRequestItem.fromJson(Map<String, dynamic> json) {
    final rawStatus = (json['status'] ?? 'pending').toString().toLowerCase();
    final status = rawStatus == 'approved'
        ? LeaveRequestStatus.approved
        : rawStatus == 'rejected'
            ? LeaveRequestStatus.rejected
            : LeaveRequestStatus.pending;
    return LeaveRequestItem(
      id: (json['id'] ?? '') as String,
      fromDate: (json['fromDate'] ?? '') as String,
      toDate: (json['toDate'] ?? '') as String,
      reason: (json['reason'] ?? '') as String,
      status: status,
      reviewNote: json['reviewNote'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'fromDate': fromDate,
        'toDate': toDate,
        'reason': reason,
        'status': status.name,
        'reviewNote': reviewNote,
      };
}

class FeedPostItem {
  const FeedPostItem({
    required this.id,
    required this.title,
    required this.content,
    required this.authorName,
    required this.tag,
    required this.createdAt,
    required this.pinned,
    required this.likes,
    required this.likedByMe,
  });

  final String id;
  final String title;
  final String content;
  final String authorName;
  final String tag;
  final String createdAt;
  final bool pinned;
  final int likes;
  final bool likedByMe;

  FeedPostItem copyWith({int? likes, bool? likedByMe}) {
    return FeedPostItem(
      id: id,
      title: title,
      content: content,
      authorName: authorName,
      tag: tag,
      createdAt: createdAt,
      pinned: pinned,
      likes: likes ?? this.likes,
      likedByMe: likedByMe ?? this.likedByMe,
    );
  }

  factory FeedPostItem.fromJson(Map<String, dynamic> json) {
    return FeedPostItem(
      id: (json['id'] ?? '') as String,
      title: (json['title'] ?? '') as String,
      content: (json['content'] ?? '') as String,
      authorName: (json['authorName'] ?? 'Nhà trường') as String,
      tag: (json['tag'] ?? 'Thông báo') as String,
      createdAt: (json['createdAt'] ?? '') as String,
      pinned: json['pinned'] == true,
      likes: (json['likes'] as num?)?.toInt() ?? 0,
      likedByMe: json['likedByMe'] == true,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'content': content,
        'authorName': authorName,
        'tag': tag,
        'createdAt': createdAt,
        'pinned': pinned,
        'likes': likes,
        'likedByMe': likedByMe,
      };
}

class ChatMessageItem {
  const ChatMessageItem({
    required this.id,
    required this.roomKey,
    required this.senderName,
    required this.isMe,
    required this.content,
    required this.createdAt,
  });

  final String id;
  final String roomKey;
  final String senderName;
  final bool isMe;
  final String content;
  final String createdAt;

  factory ChatMessageItem.fromJson(Map<String, dynamic> json) {
    return ChatMessageItem(
      id: (json['id'] ?? '') as String,
      roomKey: (json['roomKey'] ?? '') as String,
      senderName: (json['senderName'] ?? '') as String,
      isMe: json['isMe'] == true,
      content: (json['content'] ?? '') as String,
      createdAt: (json['createdAt'] ?? '') as String,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'roomKey': roomKey,
        'senderName': senderName,
        'isMe': isMe,
        'content': content,
        'createdAt': createdAt,
      };
}

/// Việc cần làm ưu tiên trên màn hình "Hôm nay của con" (`GET /parent/today`).
class ParentActionItem {
  const ParentActionItem({
    required this.id,
    required this.type,
    required this.severity,
    required this.title,
    required this.subtitle,
    required this.route,
    required this.ctaLabel,
  });

  final String id;
  final String type; // ATTENDANCE_ALERT | ACK_NOTIFICATION | CONSENT | TUITION | HOMEWORK | MEDICATION
  final String severity; // HIGH | MEDIUM | INFO
  final String title;
  final String subtitle;
  final String route;
  final String ctaLabel;

  static String _mapHrefToMobileRoute(String href, String type) {
    if (href.contains('leave-requests') || type == 'ATTENDANCE_ALERT') return '/leave-requests';
    if (href.contains('consents') || type == 'CONSENT') return '/consents';
    if (href.contains('tuition') || type == 'TUITION') return '/tuition';
    if (href.contains('medications') || type == 'MEDICATION') return '/medications';
    if (href.contains('notifications') || type == 'ACK_NOTIFICATION') return '/notifications';
    if (href.contains('meals')) return '/meals';
    if (href.contains('timetable')) return '/timetable';
    return '/weekly-digest';
  }

  factory ParentActionItem.fromJson(Map<String, dynamic> json) {
    final type = (json['type'] ?? 'INFO').toString();
    final href = (json['href'] ?? '').toString();
    return ParentActionItem(
      id: (json['id'] ?? '').toString(),
      type: type,
      severity: (json['severity'] ?? 'MEDIUM').toString(),
      title: (json['title'] ?? '').toString(),
      subtitle: (json['subtitle'] ?? '').toString(),
      route: _mapHrefToMobileRoute(href, type),
      ctaLabel: (json['ctaLabel'] ?? 'Xem ngay').toString(),
    );
  }
}

/// Bản tóm tắt tuần (`GET /parent/weekly-digest`).
class WeeklyDigestGrade {
  const WeeklyDigestGrade({
    required this.subjectName,
    required this.assessmentLabel,
    required this.score,
    this.comment,
  });

  final String subjectName;
  final String assessmentLabel;
  final double? score;
  final String? comment;

  factory WeeklyDigestGrade.fromJson(Map<String, dynamic> json) {
    return WeeklyDigestGrade(
      subjectName: (json['subjectName'] ?? 'Môn học').toString(),
      assessmentLabel: (json['assessmentLabel'] ?? '').toString(),
      score: (json['score'] as num?)?.toDouble(),
      comment: json['comment']?.toString(),
    );
  }
}

class WeeklyDigestComment {
  const WeeklyDigestComment({required this.source, required this.text});

  final String source;
  final String text;

  factory WeeklyDigestComment.fromJson(Map<String, dynamic> json) {
    return WeeklyDigestComment(
      source: (json['source'] ?? 'Giáo viên').toString(),
      text: (json['text'] ?? '').toString(),
    );
  }
}

class WeeklyDigestData {
  const WeeklyDigestData({
    required this.weekLabel,
    required this.weekStart,
    required this.weekEnd,
    required this.studentName,
    required this.className,
    required this.attendanceRatePercent,
    required this.presentCount,
    required this.totalSessions,
    required this.excusedCount,
    required this.unexcusedCount,
    required this.lateCount,
    required this.homeworkCompleted,
    required this.homeworkTotal,
    required this.grades,
    required this.teacherComments,
    required this.templateSummary,
  });

  final String weekLabel;
  final String weekStart;
  final String weekEnd;
  final String studentName;
  final String className;
  final int attendanceRatePercent;
  final int presentCount;
  final int totalSessions;
  final int excusedCount;
  final int unexcusedCount;
  final int lateCount;
  final int homeworkCompleted;
  final int homeworkTotal;
  final List<WeeklyDigestGrade> grades;
  final List<WeeklyDigestComment> teacherComments;
  final String templateSummary;

  factory WeeklyDigestData.fromJson(Map<String, dynamic> json) {
    final student = (json['student'] as Map<String, dynamic>?) ?? const {};
    final att = (json['attendance'] as Map<String, dynamic>?) ?? const {};
    final hw = (json['homeworks'] as Map<String, dynamic>?) ?? const {};
    final gradesRaw = (json['grades'] as List<dynamic>?) ?? const [];
    final commentsRaw = (json['teacherComments'] as List<dynamic>?) ?? const [];
    return WeeklyDigestData(
      weekLabel: (json['weekLabel'] ?? '').toString(),
      weekStart: (json['weekStart'] ?? '').toString(),
      weekEnd: (json['weekEnd'] ?? '').toString(),
      studentName: (student['fullName'] ?? 'Học sinh').toString(),
      className: (student['className'] ?? '—').toString(),
      attendanceRatePercent: (att['ratePercent'] as num?)?.toInt() ?? 100,
      presentCount: (att['present'] as num?)?.toInt() ?? 0,
      totalSessions: (att['total'] as num?)?.toInt() ?? 0,
      excusedCount: (att['excused'] as num?)?.toInt() ?? 0,
      unexcusedCount: (att['unexcused'] as num?)?.toInt() ?? 0,
      lateCount: (att['late'] as num?)?.toInt() ?? 0,
      homeworkCompleted: (hw['completed'] as num?)?.toInt() ?? 0,
      homeworkTotal: (hw['total'] as num?)?.toInt() ?? 0,
      grades: gradesRaw
          .map((e) => WeeklyDigestGrade.fromJson(e as Map<String, dynamic>))
          .toList(),
      teacherComments: commentsRaw
          .map((e) => WeeklyDigestComment.fromJson(e as Map<String, dynamic>))
          .toList(),
      templateSummary: (json['templateSummary'] ?? '').toString(),
    );
  }
}

/// Phiếu đồng ý điện tử (`GET /consents/my-children`).
class ConsentItem {
  const ConsentItem({
    required this.formId,
    required this.studentId,
    required this.studentName,
    required this.className,
    required this.title,
    required this.description,
    required this.categoryLabel,
    required this.deadline,
    required this.isExpired,
    required this.status,
    required this.creatorName,
    this.decision,
    this.responseNote,
    this.respondedAt,
  });

  final String formId;
  final String studentId;
  final String studentName;
  final String className;
  final String title;
  final String description;
  final String categoryLabel;
  final String deadline;
  final bool isExpired;
  final String status; // OPEN | CLOSED
  final String creatorName;
  final String? decision; // APPROVED | DECLINED | null
  final String? responseNote;
  final String? respondedAt;

  bool get isResponded => decision != null && decision!.isNotEmpty;

  ConsentItem copyWith({
    String? decision,
    String? responseNote,
    String? respondedAt,
  }) {
    return ConsentItem(
      formId: formId,
      studentId: studentId,
      studentName: studentName,
      className: className,
      title: title,
      description: description,
      categoryLabel: categoryLabel,
      deadline: deadline,
      isExpired: isExpired,
      status: status,
      creatorName: creatorName,
      decision: decision ?? this.decision,
      responseNote: responseNote ?? this.responseNote,
      respondedAt: respondedAt ?? this.respondedAt,
    );
  }

  factory ConsentItem.fromJson(Map<String, dynamic> json) {
    final resp = json['response'] as Map<String, dynamic>?;
    final rawDeadline = (json['deadline'] ?? '').toString();
    return ConsentItem(
      formId: (json['formId'] ?? json['id'] ?? '').toString(),
      studentId: (json['studentId'] ?? '').toString(),
      studentName: (json['studentName'] ?? '').toString(),
      className: (json['className'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      categoryLabel: (json['categoryLabel'] ?? json['category'] ?? 'Hoạt động').toString(),
      deadline: rawDeadline.length >= 10 ? rawDeadline.substring(0, 10) : rawDeadline,
      isExpired: json['isExpired'] == true,
      status: (json['status'] ?? 'OPEN').toString(),
      creatorName: (json['creatorName'] ?? 'Nhà trường').toString(),
      decision: resp?['decision']?.toString(),
      responseNote: resp?['note']?.toString(),
      respondedAt: resp?['respondedAt']?.toString(),
    );
  }
}

/// Học phí & VietQR (`GET /tuition/my-children`) — Phụ huynh chỉ đọc & quét QR, không tự bấm xác nhận.
class VietQrInfo {
  const VietQrInfo({
    required this.bankBin,
    required this.bankName,
    required this.accountNo,
    required this.accountName,
    required this.transferContent,
    required this.amount,
    required this.qrImageUrl,
  });

  final String bankBin;
  final String bankName;
  final String accountNo;
  final String accountName;
  final String transferContent;
  final int amount;
  final String qrImageUrl;

  factory VietQrInfo.fromJson(Map<String, dynamic> json) {
    return VietQrInfo(
      bankBin: (json['bankBin'] ?? '').toString(),
      bankName: (json['bankName'] ?? 'Ngân hàng').toString(),
      accountNo: (json['accountNo'] ?? '').toString(),
      accountName: (json['accountName'] ?? '').toString(),
      transferContent: (json['transferContent'] ?? '').toString(),
      amount: (json['amount'] as num?)?.toInt() ?? 0,
      qrImageUrl: (json['qrImageUrl'] ?? '').toString(),
    );
  }
}

class TuitionPaymentItem {
  const TuitionPaymentItem({
    required this.id,
    required this.amount,
    required this.method,
    this.provider,
    this.externalTxId,
    required this.paidAt,
  });

  final String id;
  final int amount;
  final String method;
  final String? provider;
  final String? externalTxId;
  final String paidAt;

  factory TuitionPaymentItem.fromJson(Map<String, dynamic> json) {
    final rawDate = (json['paidAt'] ?? '').toString();
    return TuitionPaymentItem(
      id: (json['id'] ?? '').toString(),
      amount: (json['amount'] as num?)?.toInt() ?? 0,
      method: (json['method'] ?? 'BANK_WEBHOOK').toString(),
      provider: json['provider']?.toString(),
      externalTxId: json['externalTxId']?.toString(),
      paidAt: rawDate.length >= 10 ? rawDate.substring(0, 10) : rawDate,
    );
  }
}

class TuitionLineItem {
  const TuitionLineItem({required this.name, required this.amount});

  final String name;
  final int amount;

  factory TuitionLineItem.fromJson(Map<String, dynamic> json) {
    return TuitionLineItem(
      name: (json['name'] ?? '').toString(),
      amount: (json['amount'] as num?)?.toInt() ?? 0,
    );
  }
}

class TuitionInvoiceItem {
  const TuitionInvoiceItem({
    required this.id,
    required this.invoiceCode,
    required this.title,
    required this.studentId,
    required this.studentName,
    required this.className,
    required this.totalAmount,
    required this.paidAmount,
    required this.remainingAmount,
    required this.dueDate,
    required this.status,
    required this.items,
    required this.payments,
    this.vietQr,
  });

  final String id;
  final String invoiceCode;
  final String title;
  final String studentId;
  final String studentName;
  final String className;
  final int totalAmount;
  final int paidAmount;
  final int remainingAmount;
  final String dueDate;
  final String status; // UNPAID | PARTIAL | PAID | OVERDUE | CANCELLED
  final List<TuitionLineItem> items;
  final List<TuitionPaymentItem> payments;
  final VietQrInfo? vietQr;

  bool get isPaid => status == 'PAID';

  factory TuitionInvoiceItem.fromJson(Map<String, dynamic> json) {
    final rawItems = (json['items'] as List<dynamic>?) ?? const [];
    final rawPayments = (json['payments'] as List<dynamic>?) ?? const [];
    final qrMap = json['vietQr'] as Map<String, dynamic>?;
    return TuitionInvoiceItem(
      id: (json['id'] ?? '').toString(),
      invoiceCode: (json['invoiceCode'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      studentId: (json['studentId'] ?? '').toString(),
      studentName: (json['studentName'] ?? '').toString(),
      className: (json['className'] ?? '—').toString(),
      totalAmount: (json['totalAmount'] as num?)?.toInt() ?? 0,
      paidAmount: (json['paidAmount'] as num?)?.toInt() ?? 0,
      remainingAmount: (json['remainingAmount'] as num?)?.toInt() ?? 0,
      dueDate: (json['dueDate'] ?? '').toString(),
      status: (json['status'] ?? 'UNPAID').toString(),
      items: rawItems
          .map((e) => TuitionLineItem.fromJson(e as Map<String, dynamic>))
          .toList(),
      payments: rawPayments
          .map((e) => TuitionPaymentItem.fromJson(e as Map<String, dynamic>))
          .toList(),
      vietQr: qrMap != null ? VietQrInfo.fromJson(qrMap) : null,
    );
  }
}

/// Dặn thuốc có Y tế trường xác nhận (`GET /medications/my-children` & `/medications/inbox`).
class MedicationLogItem {
  const MedicationLogItem({
    required this.id,
    required this.administeredDate,
    required this.timeSlot,
    required this.status,
    required this.administeredBy,
    this.note,
  });

  final String id;
  final String administeredDate;
  final String timeSlot;
  final String status; // GIVEN | SKIPPED | REFUSED
  final String administeredBy;
  final String? note;

  factory MedicationLogItem.fromJson(Map<String, dynamic> json) {
    return MedicationLogItem(
      id: (json['id'] ?? '').toString(),
      administeredDate: (json['administeredDate'] ?? '').toString(),
      timeSlot: (json['timeSlot'] ?? '').toString(),
      status: (json['status'] ?? 'GIVEN').toString(),
      administeredBy: (json['administeredBy'] ?? 'Y tế trường').toString(),
      note: json['note']?.toString(),
    );
  }
}

class MedicationRequestItem {
  const MedicationRequestItem({
    required this.id,
    required this.studentId,
    required this.studentName,
    required this.className,
    required this.medicineName,
    required this.dosage,
    required this.scheduleTimes,
    required this.startDate,
    required this.endDate,
    required this.prescriptionImageUrl,
    required this.status,
    required this.logs,
    this.allergyNotes,
    this.reviewerName,
    this.nurseNote,
  });

  final String id;
  final String studentId;
  final String studentName;
  final String className;
  final String medicineName;
  final String dosage;
  final List<String> scheduleTimes;
  final String startDate;
  final String endDate;
  final String prescriptionImageUrl;
  final String status; // PENDING_NURSE | APPROVED | REJECTED | COMPLETED
  final List<MedicationLogItem> logs;
  final String? allergyNotes;
  final String? reviewerName;
  final String? nurseNote;

  factory MedicationRequestItem.fromJson(Map<String, dynamic> json) {
    final times = (json['scheduleTimes'] as List<dynamic>?) ?? const [];
    final logsRaw = (json['logs'] as List<dynamic>?) ?? const [];
    return MedicationRequestItem(
      id: (json['id'] ?? '').toString(),
      studentId: (json['studentId'] ?? '').toString(),
      studentName: (json['studentName'] ?? '').toString(),
      className: (json['className'] ?? '—').toString(),
      medicineName: (json['medicineName'] ?? '').toString(),
      dosage: (json['dosage'] ?? '').toString(),
      scheduleTimes: times.map((e) => e.toString()).toList(),
      startDate: (json['startDate'] ?? '').toString(),
      endDate: (json['endDate'] ?? '').toString(),
      prescriptionImageUrl: (json['prescriptionImageUrl'] ?? '').toString(),
      status: (json['status'] ?? 'PENDING_NURSE').toString(),
      allergyNotes: json['allergyNotes']?.toString(),
      reviewerName: json['reviewerName']?.toString(),
      nurseNote: json['nurseNote']?.toString(),
      logs: logsRaw
          .map((e) => MedicationLogItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

/// Thực đơn bán trú tuần, Cắt cơm trước 08:00 & Dị ứng thực phẩm (`GET /meals/weekly`).
class MealMenuDay {
  const MealMenuDay({
    required this.dayOfWeek,
    required this.dayLabel,
    required this.dateStr,
    required this.lunchMain,
    required this.lunchSide,
    required this.lunchSoup,
    required this.fruit,
    required this.afternoonSnack,
    required this.allergenTags,
    required this.isToday,
    required this.isPast,
    required this.canModify,
    this.lockReason,
  });

  final int dayOfWeek;
  final String dayLabel;
  final String dateStr;
  final String lunchMain;
  final String lunchSide;
  final String lunchSoup;
  final String fruit;
  final String afternoonSnack;
  final List<String> allergenTags;
  final bool isToday;
  final bool isPast;
  final bool canModify;
  final String? lockReason;

  factory MealMenuDay.fromJson(Map<String, dynamic> json) {
    final tags = (json['allergenTags'] as List<dynamic>?) ?? const [];
    return MealMenuDay(
      dayOfWeek: (json['dayOfWeek'] as num?)?.toInt() ?? 2,
      dayLabel: (json['dayLabel'] ?? 'Thứ 2').toString(),
      dateStr: (json['dateStr'] ?? '').toString(),
      lunchMain: (json['lunchMain'] ?? '').toString(),
      lunchSide: (json['lunchSide'] ?? '').toString(),
      lunchSoup: (json['lunchSoup'] ?? '').toString(),
      fruit: (json['fruit'] ?? '').toString(),
      afternoonSnack: (json['afternoonSnack'] ?? '').toString(),
      allergenTags: tags.map((e) => e.toString()).toList(),
      isToday: json['isToday'] == true,
      isPast: json['isPast'] == true,
      canModify: json['canModify'] != false,
      lockReason: json['lockReason']?.toString(),
    );
  }
}

class MealCutItem {
  const MealCutItem({
    required this.id,
    required this.mealDate,
    required this.refundAmount,
    this.reason,
  });

  final String id;
  final String mealDate;
  final int refundAmount;
  final String? reason;

  factory MealCutItem.fromJson(Map<String, dynamic> json) {
    return MealCutItem(
      id: (json['id'] ?? '').toString(),
      mealDate: (json['mealDate'] ?? '').toString(),
      refundAmount: (json['refundAmount'] as num?)?.toInt() ?? 35000,
      reason: json['reason']?.toString(),
    );
  }
}

class ChildMealsData {
  const ChildMealsData({
    required this.studentId,
    required this.fullName,
    required this.className,
    required this.cuts,
    required this.monthCutCount,
    required this.monthRefundAmount,
    required this.allergens,
    required this.otherAllergy,
    required this.substituteNote,
  });

  final String studentId;
  final String fullName;
  final String className;
  final List<MealCutItem> cuts;
  final int monthCutCount;
  final int monthRefundAmount;
  final List<String> allergens;
  final String otherAllergy;
  final String substituteNote;

  factory ChildMealsData.fromJson(Map<String, dynamic> json) {
    final cutsRaw = (json['cuts'] as List<dynamic>?) ?? const [];
    final diet = (json['dietaryProfile'] as Map<String, dynamic>?) ?? const {};
    final al = (diet['allergens'] as List<dynamic>?) ?? const [];
    return ChildMealsData(
      studentId: (json['studentId'] ?? '').toString(),
      fullName: (json['fullName'] ?? '').toString(),
      className: (json['className'] ?? '—').toString(),
      cuts: cutsRaw.map((e) => MealCutItem.fromJson(e as Map<String, dynamic>)).toList(),
      monthCutCount: (json['monthCutCount'] as num?)?.toInt() ?? 0,
      monthRefundAmount: (json['monthRefundAmount'] as num?)?.toInt() ?? 0,
      allergens: al.map((e) => e.toString()).toList(),
      otherAllergy: (diet['otherAllergy'] ?? '').toString(),
      substituteNote: (diet['substituteNote'] ?? '').toString(),
    );
  }
}

class WeeklyMealsData {
  const WeeklyMealsData({
    required this.mealPricePerDay,
    required this.cutoffLabel,
    required this.isPastCutoffToday,
    required this.menu,
    required this.children,
  });

  final int mealPricePerDay;
  final String cutoffLabel;
  final bool isPastCutoffToday;
  final List<MealMenuDay> menu;
  final List<ChildMealsData> children;

  factory WeeklyMealsData.fromJson(Map<String, dynamic> json) {
    final menuRaw = (json['menu'] as List<dynamic>?) ?? const [];
    final childrenRaw = (json['children'] as List<dynamic>?) ?? const [];
    final vnNow = (json['vietnamNow'] as Map<String, dynamic>?) ?? const {};
    return WeeklyMealsData(
      mealPricePerDay: (json['mealPricePerDay'] as num?)?.toInt() ?? 35000,
      cutoffLabel: (json['cutoffLabel'] ?? '08:00').toString(),
      isPastCutoffToday: vnNow['isPastCutoff'] == true,
      menu: menuRaw.map((e) => MealMenuDay.fromJson(e as Map<String, dynamic>)).toList(),
      children: childrenRaw
          .map((e) => ChildMealsData.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

/// Checklist đồ dùng ngày mai do GVCN dặn thêm (`GET /timetable/class/:classId/checklist`).
class ClassChecklistItemData {
  const ClassChecklistItemData({
    required this.id,
    required this.dayOfWeek,
    required this.title,
    this.note,
    required this.createdByName,
  });

  final String id;
  final int dayOfWeek;
  final String title;
  final String? note;
  final String createdByName;

  factory ClassChecklistItemData.fromJson(Map<String, dynamic> json) {
    return ClassChecklistItemData(
      id: (json['id'] ?? '').toString(),
      dayOfWeek: (json['dayOfWeek'] as num?)?.toInt() ?? 2,
      title: (json['title'] ?? '').toString(),
      note: json['note']?.toString(),
      createdByName: (json['createdByName'] ?? 'GVCN').toString(),
    );
  }
}
