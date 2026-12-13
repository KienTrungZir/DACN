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
}

class TimetableSlot {
  const TimetableSlot({
    required this.period,
    required this.timeRange,
    required this.subjectName,
    required this.teacherName,
    required this.room,
  });

  final int period;
  final String timeRange;
  final String subjectName;
  final String teacherName;
  final String room;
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
  });

  final String id;
  final String title;
  final String content;
  final String senderName;
  final String category;
  final String createdAt;
  final bool isUrgent;
  final bool isRead;

  factory AppNotification.fromJson(Map<String, dynamic> json) {
    return AppNotification(
      id: (json['id'] ?? '') as String,
      title: (json['title'] ?? '') as String,
      content: (json['content'] ?? '') as String,
      senderName: (json['senderName'] ?? 'Nhà trường') as String,
      category: (json['category'] ?? 'GENERAL') as String,
      createdAt: (json['createdAt'] ?? '') as String,
      isUrgent: json['priority'] == 'URGENT' || json['category'] == 'URGENT',
      isRead: json['isRead'] == true,
    );
  }

  AppNotification copyWith({bool? isRead}) {
    return AppNotification(
      id: id,
      title: title,
      content: content,
      senderName: senderName,
      category: category,
      createdAt: createdAt,
      isUrgent: isUrgent,
      isRead: isRead ?? this.isRead,
    );
  }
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
}
