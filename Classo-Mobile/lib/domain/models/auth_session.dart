enum UserRole {
  parent,
  student,
  teacher,
  schoolAdmin;

  static UserRole fromApi(String? value) {
    switch (value?.toUpperCase()) {
      case 'STUDENT':
        return UserRole.student;
      case 'TEACHER':
        return UserRole.teacher;
      case 'SCHOOL_ADMIN':
      case 'SUPER_ADMIN':
        return UserRole.schoolAdmin;
      case 'PARENT':
      default:
        return UserRole.parent;
    }
  }

  String get apiValue {
    switch (this) {
      case UserRole.parent:
        return 'PARENT';
      case UserRole.student:
        return 'STUDENT';
      case UserRole.teacher:
        return 'TEACHER';
      case UserRole.schoolAdmin:
        return 'SCHOOL_ADMIN';
    }
  }

  String get displayLabel {
    switch (this) {
      case UserRole.parent:
        return 'Phụ huynh';
      case UserRole.student:
        return 'Học sinh';
      case UserRole.teacher:
        return 'Giáo viên';
      case UserRole.schoolAdmin:
        return 'Ban Giám Hiệu';
    }
  }
}

class AuthSession {
  const AuthSession({
    required this.accessToken,
    required this.userId,
    required this.schoolId,
    required this.schoolName,
    required this.fullName,
    required this.phone,
    required this.role,
    this.isDemo = false,
  });

  final String accessToken;
  final String userId;
  final String schoolId;
  final String schoolName;
  final String fullName;
  final String phone;
  final UserRole role;
  final bool isDemo;

  factory AuthSession.fromJson(Map<String, dynamic> json) {
    final user = (json['user'] as Map<String, dynamic>?) ?? json;
    return AuthSession(
      accessToken: (json['accessToken'] ?? json['access_token'] ?? '') as String,
      userId: (user['id'] ?? user['userId'] ?? '') as String,
      schoolId: (user['schoolId'] ?? '') as String,
      schoolName: (user['schoolName'] ?? 'THPT Chu Văn An') as String,
      fullName: (user['fullName'] ?? 'Người dùng Classo') as String,
      phone: (user['phone'] ?? '') as String,
      role: UserRole.fromApi(user['role'] as String?),
      isDemo: json['isDemo'] == true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'accessToken': accessToken,
      'id': userId,
      'schoolId': schoolId,
      'schoolName': schoolName,
      'fullName': fullName,
      'phone': phone,
      'role': role.apiValue,
      'isDemo': isDemo,
    };
  }

  AuthSession copyWith({UserRole? role, String? fullName}) {
    return AuthSession(
      accessToken: accessToken,
      userId: userId,
      schoolId: schoolId,
      schoolName: schoolName,
      fullName: fullName ?? this.fullName,
      phone: phone,
      role: role ?? this.role,
      isDemo: isDemo,
    );
  }
}
