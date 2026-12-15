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
      expect(repo.session?.schoolName, 'THPT Chu Văn An');

      repo.switchDemoRole(UserRole.student);
      expect(repo.session?.role, UserRole.student);
      expect(repo.session?.fullName, 'Trần Văn C');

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
          'fullName': 'Nguyễn Văn A',
          'currentRole': 'TEACHER',
          'currentSchool': {'id': 's-1', 'name': 'THPT Chu Văn An'},
        },
      });
      expect(teacherSession.role, UserRole.teacher);
      expect(teacherSession.schoolId, 's-1');
      expect(teacherSession.schoolName, 'THPT Chu Văn An');

      final adminSession = AuthSession.fromJson({
        'accessToken': 'jwt-admin',
        'user': {
          'id': 'u-admin-1',
          'phone': '0900000002',
          'fullName': 'Lê Hoàng Nam',
          'currentRole': 'SCHOOL_ADMIN',
          'currentSchool': {'id': 's-1', 'name': 'THPT Chu Văn An'},
        },
      });
      expect(adminSession.role, UserRole.schoolAdmin);

      final studentSession = AuthSession.fromJson({
        'accessToken': 'jwt-student',
        'user': {
          'id': 'u-student-1',
          'phone': '0900000005',
          'fullName': 'Trần Văn C',
          'currentRole': 'STUDENT',
          'currentSchool': {'id': 's-1', 'name': 'THPT Chu Văn An'},
        },
      });
      expect(studentSession.role, UserRole.student);
    });
  });
}
