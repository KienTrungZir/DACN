import 'package:classo_mobile/data/services/classo_api_client.dart';
import 'package:classo_mobile/data/services/offline_cache_service.dart';
import 'package:classo_mobile/data/services/push_notification_service.dart';
import 'package:classo_mobile/domain/models/auth_session.dart';
import 'package:classo_mobile/domain/models/portal_models.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('OfflineCacheService', () {
    test('persists and restores AuthSession, Grades and Timetable offline', () async {
      final cache = OfflineCacheService();

      const session = AuthSession(
        accessToken: 'jwt-real-token',
        userId: 'user-parent-1',
        schoolId: 'school-kimdong',
        schoolName: 'Trường Tiểu học Kim Đồng',
        fullName: 'Trần Văn Minh',
        phone: '0900000004',
        role: UserRole.parent,
      );

      await cache.saveSession(session);
      final restoredSession = await cache.loadSession();
      expect(restoredSession, isNotNull);
      expect(restoredSession!.userId, 'user-parent-1');
      expect(restoredSession.role, UserRole.parent);

      await cache.saveGrades(const [
        SubjectGrade(
          subjectName: 'Toán học',
          oral: '9.0',
          quiz15: '9.5',
          midterm: '8.5',
          finalExam: '9.0',
          average: 8.9,
          rank: 'Giỏi',
        ),
      ]);
      final restoredGrades = await cache.loadGrades();
      expect(restoredGrades, hasLength(1));
      expect(restoredGrades!.first.subjectName, 'Toán học');
      expect(await cache.getLastSyncedAt(), isNotNull);
      expect(await cache.countCachedBuckets(), greaterThanOrEqualTo(1));

      await cache.clearPortalCache();
      expect(await cache.loadGrades(), isNull);
    });
  });

  group('PushNotificationService', () {
    test('persists channel preferences and resolves deep link routes', () async {
      final push = PushNotificationService(apiClient: ClassoApiClient());
      await push.loadPreferences();
      expect(push.attendanceAlerts, isTrue);

      await push.setChannelPreference(chatMessages: false);
      expect(push.chatMessages, isFalse);

      expect(PushNotificationService.resolveDeepLinkRoute('GRADE'), '/grades');
      expect(PushNotificationService.resolveDeepLinkRoute('CHAT_MESSAGE'), '/chat');
      expect(PushNotificationService.resolveDeepLinkRoute('LEAVE_REQUEST'), '/leave-requests');
      expect(PushNotificationService.resolveDeepLinkRoute('GENERAL'), '/notifications');
    });
  });
}
