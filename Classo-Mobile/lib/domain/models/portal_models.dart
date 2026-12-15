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

  factory TimetableSlot.fromJson(Map<String, dynamic> json) {
    return TimetableSlot(
      period: (json['period'] as num?)?.toInt() ?? 1,
      timeRange: (json['timeRange'] ?? '07:15 - 08:00') as String,
      subjectName: (json['subjectName'] ?? 'Môn học') as String,
      teacherName: (json['teacherName'] ?? 'Giáo viên') as String,
      room: (json['room'] ?? 'Phòng 201') as String,
    );
  }

  Map<String, dynamic> toJson() => {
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

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'content': content,
        'senderName': senderName,
        'category': category,
        'createdAt': createdAt,
        'priority': isUrgent ? 'URGENT' : 'NORMAL',
        'isRead': isRead,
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
