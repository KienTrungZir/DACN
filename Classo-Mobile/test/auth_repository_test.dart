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
  });
}
