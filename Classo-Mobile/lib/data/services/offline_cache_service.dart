import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../../domain/models/auth_session.dart';
import '../../domain/models/portal_models.dart';

/// Dịch vụ lưu trữ Offline Cache bằng SharedPreferences cho ứng dụng di động Classo.
/// Giúp Phụ huynh & Học sinh xem lại Thời khóa biểu, Bảng điểm, Thông báo,
/// Đơn xin nghỉ, Bảng tin và Chat ngay cả khi mất kết nối mạng.
class OfflineCacheService {
  OfflineCacheService({SharedPreferences? prefs}) : _prefs = prefs;

  SharedPreferences? _prefs;

  static const String _sessionKey = 'classo_auth_session_v1';
  static const String _timetableKey = 'classo_cache_timetable_v1';
  static const String _gradesKey = 'classo_cache_grades_v1';
  static const String _notificationsKey = 'classo_cache_notifications_v1';
  static const String _leavesKey = 'classo_cache_leaves_v1';
  static const String _feedKey = 'classo_cache_feed_v1';
  static const String _chatPrefix = 'classo_cache_chat_v1_';
  static const String _lastSyncedKey = 'classo_cache_last_synced_v1';

  Future<SharedPreferences> _ensurePrefs() async {
    _prefs ??= await SharedPreferences.getInstance();
    return _prefs!;
  }

  Future<void> saveSession(AuthSession session) async {
    final prefs = await _ensurePrefs();
    await prefs.setString(_sessionKey, jsonEncode(session.toJson()));
  }

  Future<AuthSession?> loadSession() async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString(_sessionKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      return AuthSession.fromJson(decoded);
    } catch (_) {
      return null;
    }
  }

  Future<void> clearSession() async {
    final prefs = await _ensurePrefs();
    await prefs.remove(_sessionKey);
  }

  Future<void> _touchSyncTime(SharedPreferences prefs) async {
    await prefs.setString(_lastSyncedKey, DateTime.now().toIso8601String());
  }

  Future<DateTime?> getLastSyncedAt() async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString(_lastSyncedKey);
    if (raw == null || raw.isEmpty) return null;
    return DateTime.tryParse(raw);
  }

  Future<void> saveTimetable(List<TimetableSlot> slots) async {
    final prefs = await _ensurePrefs();
    await prefs.setString(
      _timetableKey,
      jsonEncode(slots.map((e) => e.toJson()).toList()),
    );
    await _touchSyncTime(prefs);
  }

  Future<List<TimetableSlot>?> loadTimetable() async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString(_timetableKey);
    if (raw == null) return null;
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .map((e) => TimetableSlot.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return null;
    }
  }

  Future<void> saveGrades(List<SubjectGrade> grades) async {
    final prefs = await _ensurePrefs();
    await prefs.setString(
      _gradesKey,
      jsonEncode(grades.map((e) => e.toJson()).toList()),
    );
    await _touchSyncTime(prefs);
  }

  Future<List<SubjectGrade>?> loadGrades() async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString(_gradesKey);
    if (raw == null) return null;
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .map((e) => SubjectGrade.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return null;
    }
  }

  Future<void> saveNotifications(List<AppNotification> items) async {
    final prefs = await _ensurePrefs();
    await prefs.setString(
      _notificationsKey,
      jsonEncode(items.map((e) => e.toJson()).toList()),
    );
    await _touchSyncTime(prefs);
  }

  Future<List<AppNotification>?> loadNotifications() async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString(_notificationsKey);
    if (raw == null) return null;
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .map((e) => AppNotification.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return null;
    }
  }

  Future<void> saveLeaveRequests(List<LeaveRequestItem> items) async {
    final prefs = await _ensurePrefs();
    await prefs.setString(
      _leavesKey,
      jsonEncode(items.map((e) => e.toJson()).toList()),
    );
    await _touchSyncTime(prefs);
  }

  Future<List<LeaveRequestItem>?> loadLeaveRequests() async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString(_leavesKey);
    if (raw == null) return null;
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .map((e) => LeaveRequestItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return null;
    }
  }

  Future<void> saveFeedPosts(List<FeedPostItem> items) async {
    final prefs = await _ensurePrefs();
    await prefs.setString(
      _feedKey,
      jsonEncode(items.map((e) => e.toJson()).toList()),
    );
    await _touchSyncTime(prefs);
  }

  Future<List<FeedPostItem>?> loadFeedPosts() async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString(_feedKey);
    if (raw == null) return null;
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .map((e) => FeedPostItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return null;
    }
  }

  Future<void> saveChatMessages(String roomKey, List<ChatMessageItem> items) async {
    final prefs = await _ensurePrefs();
    await prefs.setString(
      '$_chatPrefix$roomKey',
      jsonEncode(items.map((e) => e.toJson()).toList()),
    );
    await _touchSyncTime(prefs);
  }

  Future<List<ChatMessageItem>?> loadChatMessages(String roomKey) async {
    final prefs = await _ensurePrefs();
    final raw = prefs.getString('$_chatPrefix$roomKey');
    if (raw == null) return null;
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .map((e) => ChatMessageItem.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return null;
    }
  }

  Future<int> countCachedBuckets() async {
    final prefs = await _ensurePrefs();
    return prefs
        .getKeys()
        .where((k) => k.startsWith('classo_cache_') && k != _lastSyncedKey)
        .length;
  }

  Future<void> clearPortalCache() async {
    final prefs = await _ensurePrefs();
    final keys = prefs
        .getKeys()
        .where((k) => k.startsWith('classo_cache_'))
        .toList();
    for (final key in keys) {
      await prefs.remove(key);
    }
  }
}
