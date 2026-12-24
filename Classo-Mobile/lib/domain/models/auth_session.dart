enum UserRole {
  parent,
  student,
  teacher,
  schoolNurse,
  schoolAdmin;

  static UserRole fromApi(String? value) {
    switch (value?.toUpperCase()) {
      case 'STUDENT':
        return UserRole.student;
      case 'TEACHER':
        return UserRole.teacher;
      case 'SCHOOL_NURSE':
        return UserRole.schoolNurse;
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
      case UserRole.schoolNurse:
        return 'SCHOOL_NURSE';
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
      case UserRole.schoolNurse:
        return 'Y tế trường';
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
    // Backend /auth/login trả `currentRole` + `currentSchool {id, name}`;
    // phiên lưu offline dùng khóa phẳng `role`, `schoolId`, `schoolName`.
    final school = user['currentSchool'] is Map<String, dynamic>
        ? user['currentSchool'] as Map<String, dynamic>
        : null;
    final rawRole = (user['currentRole'] ?? user['role'])?.toString();
    return AuthSession(
      accessToken: (json['accessToken'] ?? json['access_token'] ?? '') as String,
      userId: (user['id'] ?? user['userId'] ?? '').toString(),
      schoolId: (user['schoolId'] ?? school?['id'] ?? '').toString(),
      schoolName: (user['schoolName'] ?? school?['name'] ?? 'Trường học Classo').toString(),
      fullName: (user['fullName'] ?? 'Người dùng Classo').toString(),
      phone: (user['phone'] ?? '').toString(),
      role: UserRole.fromApi(rawRole),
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
