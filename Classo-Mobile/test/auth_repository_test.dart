import 'package:flutter_test/flutter_test.dart';
import 'package:classo_mobile/data/repositories/auth_repository.dart';
import 'package:classo_mobile/data/services/classo_api_client.dart';
import 'package:classo_mobile/domain/models/auth_session.dart';

void main() {
  group('AuthRepository', () {
    test('loginDemo sets authenticated session and switches roles cleanly', () {
      final repo = AuthRepository(apiClient: ClassoApiClient());
      expect(repo.isAuthenticated, isFalse);

      repo.loginDemo(UserRole.parent);
      expect(repo.isAuthenticated, isTrue);
      expect(repo.session?.role, UserRole.parent);
      expect(repo.session?.schoolName, 'Trường Tiểu học Kim Đồng');

      repo.switchDemoRole(UserRole.student);
      expect(repo.session?.role, UserRole.student);
      expect(repo.session?.fullName, 'Trần Minh Khang');

      repo.logout();
      expect(repo.isAuthenticated, isFalse);
      expect(repo.session, isNull);
    });

    test('AuthSession.fromJson parses currentRole and currentSchool from Backend /auth/login', () {
      final teacherSession = AuthSession.fromJson({
        'accessToken': 'jwt-teacher',
        'user': {
          'id': 'u-teacher-1',
          'phone': '0900000003',
          'fullName': 'Trần Thị Mai',
          'currentRole': 'TEACHER',
          'currentSchool': {'id': 's-1', 'name': 'Trường Tiểu học Kim Đồng'},
        },
      });
      expect(teacherSession.role, UserRole.teacher);
      expect(teacherSession.schoolId, 's-1');
      expect(teacherSession.schoolName, 'Trường Tiểu học Kim Đồng');

      final adminSession = AuthSession.fromJson({
        'accessToken': 'jwt-admin',
        'user': {
          'id': 'u-admin-1',
          'phone': '0900000002',
          'fullName': 'Nguyễn Thị Lan Hương',
          'currentRole': 'SCHOOL_ADMIN',
          'currentSchool': {'id': 's-1', 'name': 'Trường Tiểu học Kim Đồng'},
        },
      });
      expect(adminSession.role, UserRole.schoolAdmin);

      final studentSession = AuthSession.fromJson({
        'accessToken': 'jwt-student',
        'user': {
          'id': 'u-student-1',
          'phone': '0900000005',
          'fullName': 'Trần Minh Khang',
          'currentRole': 'STUDENT',
          'currentSchool': {'id': 's-1', 'name': 'Trường Tiểu học Kim Đồng'},
        },
      });
      expect(studentSession.role, UserRole.student);

      final nurseSession = AuthSession.fromJson({
        'accessToken': 'jwt-nurse',
        'user': {
          'id': 'u-nurse-1',
          'phone': '0900000006',
          'fullName': 'Cô Nguyễn Thị Hạnh',
          'currentRole': 'SCHOOL_NURSE',
          'currentSchool': {'id': 's-1', 'name': 'Trường Tiểu học Kim Đồng'},
        },
      });
      expect(nurseSession.role, UserRole.schoolNurse);
      expect(nurseSession.role.apiValue, 'SCHOOL_NURSE');
      expect(nurseSession.role.displayLabel, 'Y tế trường');
    });
  });
}
