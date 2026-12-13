# Classo-Mobile Guidelines (Flutter & Android Studio)

## Tech Stack
- Framework: **Flutter (Dart)** — Phát triển và chạy thử trên **Android Studio** (Android & iOS)
- Architecture: Layered Architecture (UI / Logic / Data) theo chuẩn skill `flutter-apply-architecture-best-practices`
- Routing: `go_router` (Declarative Routing + Deep Linking)
- Networking: `http` / `dio` kết nối trực tiếp `Classo-Backend` REST API & WebSocket
- Localization: `flutter_localizations` + `intl` (Tiếng Việt mặc định)
- Push Notifications: Firebase Cloud Messaging (FCM)
- UI Design Source: Đồng bộ trực tiếp từ Figma (`https://www.figma.com/design/1WaGMz9J8fCIQ5k6dsoX5S` — Page `03 — Mobile App (Flutter)`)

## Key Rules
1. Giao diện tối ưu chính cho **Phụ huynh** và **Học sinh** (Material 3 + Classo Design Tokens).
2. Trải nghiệm chạm nhanh: Xem trạng thái điểm danh hôm nay của con, nộp đơn xin nghỉ, xem thời khóa biểu chỉ trong 1 chạm.
3. Đảm bảo Accessibility (WCAG 2.1 AA) và hỗ trợ Responsive (Phone & Tablet).
4. Hỗ trợ offline caching cho Thời khóa biểu và thông báo đã nhận.
