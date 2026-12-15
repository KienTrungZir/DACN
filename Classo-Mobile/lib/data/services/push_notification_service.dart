import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'classo_api_client.dart';

/// Quản lý Push Notifications (FCM / APNs) và cấu hình kênh nhận thông báo đẩy.
class PushNotificationService extends ChangeNotifier {
  PushNotificationService({
    required ClassoApiClient apiClient,
    SharedPreferences? prefs,
  })  : _apiClient = apiClient,
        _prefs = prefs;

  final ClassoApiClient _apiClient;
  SharedPreferences? _prefs;

  static const String _tokenKey = 'classo_fcm_device_token_v1';
  static const String _prefAttendance = 'classo_push_attendance_v1';
  static const String _prefGrades = 'classo_push_grades_v1';
  static const String _prefAnnouncements = 'classo_push_announcements_v1';
  static const String _prefChat = 'classo_push_chat_v1';

  String? _deviceToken;
  bool _isRegisteredWithServer = false;
  bool _attendanceAlerts = true;
  bool _gradeUpdates = true;
  bool _schoolAnnouncements = true;
  bool _chatMessages = true;

  String? get deviceToken => _deviceToken;
  bool get isRegisteredWithServer => _isRegisteredWithServer;
  bool get attendanceAlerts => _attendanceAlerts;
  bool get gradeUpdates => _gradeUpdates;
  bool get schoolAnnouncements => _schoolAnnouncements;
  bool get chatMessages => _chatMessages;

  Future<SharedPreferences> _ensurePrefs() async {
    _prefs ??= await SharedPreferences.getInstance();
    return _prefs!;
  }

  Future<void> loadPreferences() async {
    final prefs = await _ensurePrefs();
    _deviceToken = prefs.getString(_tokenKey);
    _attendanceAlerts = prefs.getBool(_prefAttendance) ?? true;
    _gradeUpdates = prefs.getBool(_prefGrades) ?? true;
    _schoolAnnouncements = prefs.getBool(_prefAnnouncements) ?? true;
    _chatMessages = prefs.getBool(_prefChat) ?? true;
    notifyListeners();
  }

  Future<void> setChannelPreference({
    bool? attendanceAlerts,
    bool? gradeUpdates,
    bool? schoolAnnouncements,
    bool? chatMessages,
  }) async {
    final prefs = await _ensurePrefs();
    if (attendanceAlerts != null) {
      _attendanceAlerts = attendanceAlerts;
      await prefs.setBool(_prefAttendance, attendanceAlerts);
    }
    if (gradeUpdates != null) {
      _gradeUpdates = gradeUpdates;
      await prefs.setBool(_prefGrades, gradeUpdates);
    }
    if (schoolAnnouncements != null) {
      _schoolAnnouncements = schoolAnnouncements;
      await prefs.setBool(_prefAnnouncements, schoolAnnouncements);
    }
    if (chatMessages != null) {
      _chatMessages = chatMessages;
      await prefs.setBool(_prefChat, chatMessages);
    }
    notifyListeners();
  }

  String _detectPlatform() {
    switch (defaultTargetPlatform) {
      case TargetPlatform.iOS:
        return 'IOS';
      case TargetPlatform.android:
        return 'ANDROID';
      default:
        return 'WEB';
    }
  }

  /// Đăng ký FCM token với Classo-Backend (`POST /notifications/devices/register`).
  /// Khi chưa tích hợp `firebase_messaging` native trên thiết bị thật, tự sinh local device token
  /// để kiểm thử luồng đăng ký thiết bị đầu-cuối.
  Future<bool> registerDevice({
    String? fcmToken,
    String? deviceName,
    bool isDemo = false,
  }) async {
    final prefs = await _ensurePrefs();
    final platform = _detectPlatform();
    final token = (fcmToken != null && fcmToken.trim().isNotEmpty)
        ? fcmToken.trim()
        : (_deviceToken ??
            'classo_${platform.toLowerCase()}_${DateTime.now().millisecondsSinceEpoch}');

    _deviceToken = token;
    await prefs.setString(_tokenKey, token);

    if (isDemo) {
      _isRegisteredWithServer = false;
      notifyListeners();
      return false;
    }

    try {
      await _apiClient.post(
        '/notifications/devices/register',
        body: {
          'token': token,
          'platform': platform,
          'deviceName': deviceName ?? 'Classo Mobile ($platform)',
        },
      );
      _isRegisteredWithServer = true;
      notifyListeners();
      return true;
    } catch (_) {
      _isRegisteredWithServer = false;
      notifyListeners();
      return false;
    }
  }

  /// Hủy đăng ký FCM token trên server khi người dùng đăng xuất.
  Future<void> unregisterDevice({bool isDemo = false}) async {
    final token = _deviceToken;
    if (!isDemo && token != null && token.isNotEmpty) {
      try {
        await _apiClient.delete(
          '/notifications/devices/unregister',
          body: {'token': token},
        );
      } catch (_) {
        // Bỏ qua lỗi mạng khi đăng xuất offline
      }
    }
    _isRegisteredWithServer = false;
    notifyListeners();
  }

  /// Ánh xạ danh mục thông báo đẩy FCM sang route `go_router` tương ứng.
  static String resolveDeepLinkRoute(String? category) {
    switch (category?.toUpperCase()) {
      case 'GRADE':
      case 'ACADEMIC':
        return '/grades';
      case 'CHAT':
      case 'CHAT_MESSAGE':
        return '/chat';
      case 'LEAVE':
      case 'LEAVE_REQUEST':
        return '/leave-requests';
      case 'FEED':
      case 'FEED_POST':
        return '/feed';
      default:
        return '/notifications';
    }
  }
}
