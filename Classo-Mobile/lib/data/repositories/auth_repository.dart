import 'package:flutter/foundation.dart';
import '../../domain/models/auth_session.dart';
import '../services/classo_api_client.dart';
import '../services/offline_cache_service.dart';
import '../services/push_notification_service.dart';

/// Single Source of Truth cho phiên đăng nhập người dùng (JWT + Offline Persistence + FCM).
class AuthRepository extends ChangeNotifier {
  AuthRepository({
    required ClassoApiClient apiClient,
    OfflineCacheService? cacheService,
    PushNotificationService? pushService,
  })  : _apiClient = apiClient,
        _cacheService = cacheService,
        _pushService = pushService;

  final ClassoApiClient _apiClient;
  final OfflineCacheService? _cacheService;
  final PushNotificationService? _pushService;
  AuthSession? _session;

  AuthSession? get session => _session;
  bool get isAuthenticated => _session != null;

  /// Khôi phục phiên đăng nhập đã lưu từ SharedPreferences khi mở lại ứng dụng.
  Future<void> restoreSession() async {
    final saved = await _cacheService?.loadSession();
    if (saved == null) return;
    _session = saved;
    if (!saved.isDemo && saved.accessToken.isNotEmpty) {
      _apiClient.setAccessToken(saved.accessToken);
    }
    await _pushService?.loadPreferences();
    if (!saved.isDemo) {
      _pushService?.registerDevice(isDemo: false).ignore();
    }
    notifyListeners();
  }

  Future<AuthSession> login({
    required String phone,
    required String password,
  }) async {
    final data = await _apiClient.post(
      '/auth/login',
      body: {'phone': phone.trim(), 'password': password},
    );
    final newSession = AuthSession.fromJson(data);
    _session = newSession;
    _apiClient.setAccessToken(newSession.accessToken);
    await _cacheService?.saveSession(newSession);
    _pushService?.registerDevice(isDemo: false).ignore();
    notifyListeners();
    return newSession;
  }

  void loginDemo(UserRole role) {
    final fullName = switch (role) {
      UserRole.student => 'Trần Minh Khang',
      UserRole.schoolNurse => 'Cô Nguyễn Thị Hạnh',
      UserRole.teacher => 'Cô Trần Thị Mai',
      UserRole.schoolAdmin => 'Cô Nguyễn Thị Lan Hương',
      UserRole.parent => 'Anh Trần Văn Minh',
    };
    final phone = switch (role) {
      UserRole.student => '0900000005',
      UserRole.schoolNurse => '0900000006',
      UserRole.teacher => '0900000003',
      UserRole.schoolAdmin => '0900000002',
      UserRole.parent => '0900000004',
    };
    _session = AuthSession(
      accessToken: 'demo-token',
      userId: 'demo-${role.name}-1',
      schoolId: 'demo-school-kimdong',
      schoolName: 'Trường Tiểu học Kim Đồng',
      fullName: fullName,
      phone: phone,
      role: role,
      isDemo: true,
    );
    _apiClient.setAccessToken(null);
    _cacheService?.saveSession(_session!).ignore();
    notifyListeners();
  }

  void switchDemoRole(UserRole role) {
    if (_session == null) return;
    final fullName = switch (role) {
      UserRole.student => 'Trần Minh Khang',
      UserRole.schoolNurse => 'Cô Nguyễn Thị Hạnh',
      UserRole.teacher => 'Cô Trần Thị Mai',
      UserRole.schoolAdmin => 'Cô Nguyễn Thị Lan Hương',
      UserRole.parent => 'Anh Trần Văn Minh',
    };
    _session = _session!.copyWith(
      role: role,
      fullName: fullName,
    );
    _cacheService?.saveSession(_session!).ignore();
    notifyListeners();
  }

  void logout() {
    final wasDemo = _session?.isDemo ?? true;
    _pushService?.unregisterDevice(isDemo: wasDemo).ignore();
    _cacheService?.clearSession().ignore();
    _session = null;
    _apiClient.setAccessToken(null);
    notifyListeners();
  }
}
