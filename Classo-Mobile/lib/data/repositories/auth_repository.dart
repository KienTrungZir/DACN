import 'package:flutter/foundation.dart';
import '../../domain/models/auth_session.dart';
import '../services/classo_api_client.dart';

/// Single Source of Truth cho phiên đăng nhập người dùng (JWT + Demo fallback).
class AuthRepository extends ChangeNotifier {
  AuthRepository({required ClassoApiClient apiClient}) : _apiClient = apiClient;

  final ClassoApiClient _apiClient;
  AuthSession? _session;

  AuthSession? get session => _session;
  bool get isAuthenticated => _session != null;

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
    notifyListeners();
    return newSession;
  }

  void loginDemo(UserRole role) {
    _session = AuthSession(
      accessToken: 'demo-token',
      userId: role == UserRole.student ? 'demo-student-1' : 'demo-parent-1',
      schoolId: 'demo-school-cva',
      schoolName: 'THPT Chu Văn An',
      fullName: role == UserRole.student ? 'Trần Văn C' : 'Bác Trần Văn B',
      phone: role == UserRole.student ? '0901000004' : '0901000003',
      role: role,
      isDemo: true,
    );
    _apiClient.setAccessToken(null);
    notifyListeners();
  }

  void switchDemoRole(UserRole role) {
    if (_session == null) return;
    _session = _session!.copyWith(
      role: role,
      fullName: role == UserRole.student ? 'Trần Văn C' : 'Bác Trần Văn B',
    );
    notifyListeners();
  }

  void logout() {
    _session = null;
    _apiClient.setAccessToken(null);
    notifyListeners();
  }
}
