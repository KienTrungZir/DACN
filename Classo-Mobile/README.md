# Classo Mobile (Flutter & Dart)

Ứng dụng di động chính thức của nền tảng **Classo** dành cho **Phụ huynh** và **Học sinh**, thiết kế đồng bộ từ Figma (`03 — Mobile App (Flutter)`) và kết nối trực tiếp tới `Classo-Backend` (NestJS REST API & WebSocket).

## Kiến trúc (Layered Architecture — MVVM)
```text
lib/
├── main.dart
├── data/
│   ├── repositories/   # AuthRepository, StudentPortalRepository
│   └── services/       # ClassoApiClient (HTTP + JWT Bearer)
├── domain/
│   └── models/         # AuthSession, StudentOverview, SubjectGrade, TimetableSlot, AppNotification
└── ui/
    ├── core/           # ClassoTheme (Classo Tokens), AppRouter (go_router)
    └── features/
        ├── auth/       # LoginView & AuthViewModel
        ├── home/       # ParentHomeView, StudentHomeView & HomeViewModel
        ├── grades/     # GradesView
        ├── notifications/ # NotificationsView
        └── profile/    # ProfileView
```

## Chạy thử trên Android Studio
1. Cài đặt **Flutter SDK** (3.22+) và mở thư mục `Classo-Mobile` bằng **Android Studio**.
2. Nếu chưa có thư mục native `android/` hoặc `ios/`, chạy 1 lần trong terminal:
   ```bash
   flutter create . --platforms=android,ios
   flutter pub get
   ```
3. Kiểm tra phân tích tĩnh và chạy unit/widget test:
   ```bash
   dart analyze
   flutter test
   ```
4. Chạy trên máy ảo Android / thiết bị thật (trỏ về API Cloudflare Tunnel hoặc localhost):
   ```bash
   flutter run --dart-define=CLASSO_API_URL=https://api-classo.localexplorerai.site/api/v1
   ```
