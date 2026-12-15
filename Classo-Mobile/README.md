# Classo Mobile (Flutter & Dart)

Ứng dụng di động chính thức của nền tảng **Classo** dành cho **Phụ huynh** và **Học sinh**, thiết kế đồng bộ từ Figma (`03 — Mobile App (Flutter)`) và kết nối trực tiếp tới `Classo-Backend` (NestJS REST API & WebSocket).

## Kiến trúc (Layered Architecture — MVVM)
```text
lib/
├── main.dart
├── data/
│   ├── repositories/   # AuthRepository, PortalRepository (Offline-first fallback)
│   └── services/       # ClassoApiClient (HTTP + JWT), OfflineCacheService, PushNotificationService (FCM)
├── domain/
│   └── models/         # AuthSession, SubjectGrade, TimetableSlot, AppNotification, LeaveRequestItem, FeedPostItem, ChatMessageItem
└── ui/
    ├── core/           # ClassoTheme (Classo Tokens), AppRouter (go_router)
    └── features/
        ├── auth/           # LoginView
        ├── home/           # HomeShellView (Phụ huynh & Học sinh)
        ├── grades/         # GradesView
        ├── notifications/  # NotificationsView
        ├── leave_requests/ # LeaveRequestsView
        ├── feed/           # FeedView
        ├── chat/           # ChatView
        └── profile/        # ProfileView (Cài đặt Push FCM & Offline Cache)
```

## Push Notifications (FCM) & Offline Cache
- **Offline Cache (`OfflineCacheService`)**: Tự động lưu phiên đăng nhập (`AuthSession`), Thời khóa biểu, Bảng điểm, Thông báo, Đơn nghỉ phép, Bảng tin và Chat vào `SharedPreferences`. Khi thiết bị mất mạng, ứng dụng tự phục vụ dữ liệu gần nhất đã đồng bộ và cho phép xóa cache trong mục `Tài khoản & Cài đặt`.
- **Push Notifications (`PushNotificationService`)**:
  - Tự động gọi `POST /api/v1/notifications/devices/register` khi đăng nhập và `DELETE /api/v1/notifications/devices/unregister` khi đăng xuất.
  - Để bật FCM trên thiết bị thật, đặt `google-services.json` vào `android/app/` (Android) hoặc `GoogleService-Info.plist` vào `ios/Runner/` (iOS), cấu hình `FCM_SERVER_KEY` trong `Classo-Backend/.env` và truyền FCM token từ `FirebaseMessaging.instance.getToken()` vào `pushService.registerDevice(fcmToken: token)`.

## Chạy thử & Build trên Android Studio / iOS
1. Cài đặt **Flutter SDK** (3.22+) và mở thư mục `Classo-Mobile` bằng **Android Studio** (hoặc Xcode trên macOS).
2. Nếu chưa có thư mục native `android/` hoặc `ios/`, chạy 1 lần trong terminal:
   ```bash
   flutter create . --platforms=android,ios
   flutter pub get
   ```
3. Kiểm tra phân tích tĩnh và chạy toàn bộ 4 bộ unit/widget test:
   ```bash
   dart analyze
   flutter test
   ```
4. Chạy trên máy ảo Android / thiết bị thật:
   ```bash
   # Kết nối Backend Local từ Android Emulator (10.0.2.2 trỏ về localhost máy host)
   flutter run --dart-define=CLASSO_API_URL=http://10.0.2.2:4100/api/v1

   # Hoặc kết nối Backend qua Cloudflare Tunnel
   flutter run --dart-define=CLASSO_API_URL=https://api-classo.localexplorerai.site/api/v1
   ```
5. Đóng gói bản cài đặt thử nghiệm (APK / IPA):
   ```bash
   flutter build apk --release --dart-define=CLASSO_API_URL=https://api-classo.localexplorerai.site/api/v1
   ```
