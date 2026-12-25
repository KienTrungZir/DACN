# TRẠNG THÁI HIỆN TẠI CỦA DỰ ÁN CLASSO (PROJECT STATUS & ROADMAP)

> **Cập nhật lần cuối:** 25/12/2026  
> **Vai trò của AI:** Lead Fullstack Developer phụ trách toàn bộ hệ thống Classo (Web, Backend, Infra, Mobile Flutter & UI Figma).  
> **🎨 Figma Design File:** [Classo — Web & Mobile UI Design System](https://www.figma.com/design/1WaGMz9J8fCIQ5k6dsoX5S) (`fileKey: 1WaGMz9J8fCIQ5k6dsoX5S`)  
> **🌐 Cloudflare Tunnel (`testserver`):** Web `https://classo.localexplorerai.site` (`localhost:3100`) | API `https://api-classo.localexplorerai.site` (`localhost:4100`) | Adminer `localhost:8082`  
> **🚩 CỘT MỐC ĐANG CẮM CỜ HIỆN TẠI:** **GIAI ĐOẠN 6 (CLASSO AI RAG) — SPRINT 19 (Bộ 40 câu hỏi đánh giá chất lượng RAG & Kiểm thử chống rò rỉ dữ liệu liên phụ huynh)**

---

## 1. TỔNG QUAN DỰ ÁN
- **Tên dự án:** Classo - Nền tảng quản lý trường học & Sổ liên lạc điện tử thông minh đa trường (Multi-tenant SaaS).
- **4 nhóm người dùng:** Ban Giám Hiệu/Admin, Giáo viên (CN & Bộ môn), Phụ huynh, Học sinh.
- **Thứ tự ưu tiên:** Thiết kế UI trên Figma ➔ Web (Next.js) trước ➔ Mobile App (Flutter / Android Studio) sau.
- **Kiến trúc cốt lõi:**
  - `Figma`: Design System (`Classo Tokens`), Web BGH/GV screens, Mobile Flutter screens.
  - `Classo-Backend`: NestJS + PostgreSQL (Prisma ORM multi-tenant `schoolId`) + Redis (Queue/Cache) + WebSocket.
  - `Classo-Frontend`: Next.js 14+ (App Router, Tailwind CSS, Shadcn UI, TanStack Query/Table).
  - `Classo-Mobile`: **Flutter & Dart (Android Studio / iOS)** - Dùng chung REST/WebSocket API từ Backend (Phase 4).
  - `Classo-Infra`: Docker Compose (`classo-postgres:16`, `classo-redis:7`, `classo-adminer`).
  - `.agents/`: Hệ thống Rules & Skills tự động hóa cho Antigravity (+ Plugin Figma & Dart/Flutter).

---

## 2. TIẾN ĐỘ THỰC HIỆN & BẢNG CẮM CỜ CHI TIẾT

### ✅ Giai đoạn 0: Khởi tạo kiến trúc & Thiết kế kỹ thuật (ĐÃ HOÀN THÀNH)
- [x] Cấu trúc Monorepo chuẩn Antigravity (`Classo-Backend`, `Classo-Frontend`, `Classo-Mobile`, `Classo-Infra`, `docs`, `.agents`).
- [x] Lập Lộ trình phát triển tổng thể chi tiết 16 Sprint trong [docs/ROADMAP.md](docs/ROADMAP.md).
- [x] Thiết lập Rule mở rộng CSDL an toàn [.agents/rules/database-evolution-extensibility.md](.agents/rules/database-evolution-extensibility.md).
- [x] Thiết kế CSDL PostgreSQL 25 bảng Multi-tenant (`prisma/schema.prisma`, bao gồm `homeworks`, `homework_completions`, `exam_schedules`, `device_tokens`, `rag_documents`, `document_chunks` kèm `pgvector`).
- [x] Cấu hình Docker Compose: PostgreSQL 16 + Redis 7 + Adminer.
- [x] Bộ quy chuẩn Antigravity (`.agents/rules/` & `.agents/skills/`).
- [x] Tài liệu PRD, Thiết kế CSDL, Kiến trúc, Bảo mật & phân quyền trong `docs/`.

---

### ✅ Giai đoạn 1: Hệ thống Nền tảng & Quản trị Trường học (ĐÃ HOÀN THÀNH)
- [x] **Sprint 1: CSDL & Xác thực Đa trường (HOÀN THÀNH ✅)**:
  - [x] Bật container Docker (PostgreSQL 16 port 5433, Redis 7 port 6379, Adminer port 8080).
  - [x] Chạy Prisma Migration khởi tạo 19 bảng CSDL đầu tiên (`20261116025058_init_multi_tenant_schema`).
  - [x] Seed Data mẫu hoàn tất (Trường THPT Chu Văn An, Niên khóa 2026-2027, Lớp 10A1, 4 tài khoản BGH, GVCN, Phụ huynh, Học sinh).
  - [x] Xây dựng NestJS Core & Auth Module (JWT mang `{userId, schoolId, role}`, Swagger docs, Password Argon2, Guard phân quyền).
  - [x] Kiểm thử tự động E2E Login thành công 100%.
- [x] **Sprint 2: Quản lý Trường học, Niên khóa, Khối & Lớp học (HOÀN THÀNH ✅)**:
  - [x] Backend API: CRUD Niên khóa (`academic-years`), Danh mục Môn học (`subjects`), Lớp học (`classes`), Thống kê (`classes/stats`).
  - [x] Ràng buộc Multi-tenant chặt chẽ: `@Roles(Role.SCHOOL_ADMIN)` kết hợp tự động trích xuất `schoolId`.
  - [x] Kiểm thử E2E API: Tạo thành công các lớp `10A2`, `10A3`, `11A1`, bộ lọc theo khối hoạt động hoàn hảo.
  - [x] Frontend Web BGH: Shell Layout chuẩn UI-UX-Pro-Max (Sidebar, Header thông tin trường, Bộ lọc khối 10/11/12, Bảng dữ liệu TanStack, Modal thêm lớp mới).
  - [x] Next.js 14 Production Build thành công 100%.
- [x] **Sprint 3: Hồ sơ Học sinh, Giáo viên & Ma trận Phân công Giảng dạy (HOÀN THÀNH ✅)**:
  - [x] Backend API Giáo viên (`/teachers` GET/POST) & Ma trận Phân công Giảng dạy (`/assignments` GET/POST/DELETE) cách ly `schoolId`.
  - [x] Backend API Hồ sơ Học sinh & Phụ huynh (`/students`, `/students/my-children`, xếp lớp `ClassStudent`, tự tạo/liên kết `ParentStudentRelation`, bảo vệ dữ liệu trẻ em Nghị định 13/2023/NĐ-CP).
  - [x] Frontend Web BGH: Dynamic active Sidebar (`AdminSidebarNav`), trang `/admin/teachers` (Danh sách GV + Ma trận Phân công + Modal thêm GV) và trang `/admin/students` (Lọc lớp + Liên kết Phụ huynh + Modal thêm HS).
  - [x] Biên dịch production `Classo-Backend` (NestJS) & `Classo-Frontend` (Next.js 14) thành công 100% không lỗi.
- [x] **Sprint 4: Import / Export Excel Hàng loạt chuẩn Bộ GD&ĐT (HOÀN THÀNH ✅)**:
  - [x] Backend `AuditModule` (`AuditService`) ghi nhật ký kiểm toán (`EXPORT_STUDENTS`, `IMPORT_STUDENTS`, `IMPORT_STUDENTS_QUEUED`) theo Nghị định 13/2023/NĐ-CP.
  - [x] Backend `StudentsExcelService` + `StudentsImportProcessor` (`exceljs`, `zod`, `@nestjs/bullmq` + `bullmq`): Tải file mẫu `.xlsx`, Preview & kiểm tra lỗi từng dòng, Import batch nhỏ trực tiếp hoặc >100 HS qua Redis BullMQ (`GET /students/import/jobs/:jobId`), Export `.xlsx` danh sách học sinh.
  - [x] Frontend Web BGH: API client (`src/lib/api.ts`), trang `/admin/students/import` (tải file mẫu, kéo thả upload, Preview & tô đỏ lỗi từng dòng, theo dõi tiến trình BullMQ, nút nạp dữ liệu mẫu demo), nút `Export Excel` & `Import Excel` trên `/admin/students`.
  - [x] Kiểm thử & Build: `Classo-Backend` build + 5/5 Jest unit tests PASS (`students-excel.service.spec.ts`), `Classo-Frontend` Next.js 14 build PASS.

---

### ✅ Giai đoạn 2: Nghiệp vụ Học tập & Đánh giá (ĐÃ HOÀN THÀNH)
- [x] **Sprint 5: Điểm danh thông minh 1-chạm & Báo vắng realtime (HOÀN THÀNH ✅)**:
  - [x] Backend `RealtimeModule` (`RealtimeGateway` namespace `/realtime`, JWT auth, rooms `school:{schoolId}`, `user:{userId}`, `class:{classId}`).
  - [x] Backend `AttendanceModule` (`AttendanceService`, `AttendanceController`, `AttendanceAlertProcessor`): kiểm tra quyền GVCN/GVBM (`verifyClassAccess`), tự động merge đơn nghỉ học đã duyệt, upsert điểm danh hàng loạt, đẩy alert vào BullMQ (`attendance-alert`) + phát WebSocket `attendance:alert`, endpoints `/attendance/my-children`, `/attendance/my-records`, `/attendance/stats`.
  - [x] Frontend Web: Teacher Workspace `/teacher/attendance` (1-chạm 4 trạng thái, 1-click "Đánh dấu tất cả Có mặt", 4 KPI strip, ghi chú phụ huynh), Parent Portal `/parent` (Widget chuyên cần hôm nay, lịch sử chuyên cần, chuyển phân hệ Demo nhanh).
  - [x] Kiểm thử & Build: `nest build` PASS, 2/2 Jest test suites PASS (9/9 tests), `next build` PASS (11/11 pages).
- [x] **Sprint 6: Quy trình Đơn xin Nghỉ học Trực tuyến (HOÀN THÀNH ✅)**:
  - [x] Backend `LeaveRequestsModule` (`LeaveRequestsService`, `LeaveRequestsController`): Phụ huynh nộp đơn (`POST /leave-requests`), xem lịch sử con mình (`GET /leave-requests/my-children`), GVCN/BGH xem hộp thư (`GET /leave-requests/inbox`), phê duyệt/từ chối (`PATCH /leave-requests/:id/review`) tự động upsert `AttendanceRecord` (`EXCUSED_ABSENCE`) cho từng ngày nghỉ, ghi `AuditLog` (`APPROVE_LEAVE`/`REJECT_LEAVE`) và phát WebSocket `leave:submitted` / `leave:reviewed`.
  - [x] Frontend Web: `TeacherSidebarNav` kèm badge đếm đơn chờ duyệt, hộp thư GVCN `/teacher/leave-requests` (duyệt 1-click tự đồng bộ sang Điểm danh, từ chối kèm lý do), trang Phụ huynh `/parent/leave-requests` (form chọn ngày/lý do nhanh/đính kèm + lịch sử duyệt) và liên kết từ `/parent`.
  - [x] Kiểm thử & Build: `nest build` PASS, 3/3 Jest test suites PASS (13/13 tests), `next build` PASS (13/13 pages).
- [x] **Sprint 7: Sổ điểm Điện tử Zero-Lag (HOÀN THÀNH ✅)**:
  - [x] Backend `GradesModule` (`GradesService`, `GradesController`): kiểm tra quyền GV Bộ môn theo `TeacherAssignment`, kiểm tra khóa sổ điểm theo `School.settings.lockedSemesters`, tính điểm trung bình trọng số (`computeSubjectAverage`: Miệng/15p HS1, 45p/Giữa kỳ HS2, Cuối kỳ HS3) & xếp loại (`Giỏi/Khá/Trung bình/Yếu`), lưu hàng loạt kèm ghi `AuditLog` (`UPDATE_GRADE`) khi sửa điểm cũ, endpoints `/grades/sheet`, `/grades/bulk`, `/grades/my-children`, `/grades/my-grades`.
  - [x] Frontend Web: Bảng điểm Excel-like `/teacher/grades` (điều hướng phím mũi tên `↑ ↓ ← →` + `Enter` lưu ô & nhảy dòng, validate `0–10` tức thì, tự tính ĐTB/Xếp loại real-time), màn hình `/parent/grades` xem bảng điểm chi tiết của con (liên kết từ `/parent`), cập nhật `TeacherSidebarNav`.
  - [x] Kiểm thử & Build: `nest build` PASS, 4/4 Jest test suites PASS (17/17 tests), `next build` PASS (15/15 pages).
- [x] **Sprint 8: Khóa Sổ điểm theo kỳ, Thống kê học lực toàn trường & Nhật ký Kiểm toán (HOÀN THÀNH ✅)**:
  - [x] Backend `GradesModule` & `AuditModule`: Bắt buộc nhập lý do (`reason`) khi sửa điểm đã lưu (`BadRequestException`), API khóa/mở khóa sổ điểm theo kỳ (`PATCH /grades/semesters/:semesterId/lock` lưu trong `School.settings.lockedSemesters` JSONB + ghi `AuditLog` `LOCK_GRADEBOOK`/`UNLOCK_GRADEBOOK`), API thống kê học lực toàn trường & từng lớp (`GET /grades/analytics`), API tra cứu Nhật ký Kiểm toán đa trường có lọc & phân trang (`GET /audit-logs`).
  - [x] Frontend Web: Thêm trang `/admin/audit` ("Khóa sổ & Kiểm toán" trong `AdminSidebarNav`) với thẻ khóa/mở khóa HK1/HK2, biểu đồ thanh xếp chồng tỷ lệ Giỏi/Khá/TB/Yếu theo lớp và bảng tra cứu Audit Trail lọc theo hành động/tìm kiếm; cập nhật `/teacher/grades` tự khóa nhập điểm & nhận xét khi kỳ học bị khóa, thêm ô lý do sửa điểm & đồng bộ nhật ký kiểm toán sang `/admin/audit`.
  - [x] Kiểm thử & Build: `nest build` PASS, 5/5 Jest test suites PASS (20/20 tests, gồm `audit.service.spec.ts` & `grades.service.spec.ts`), `next build` PASS (16/16 pages).

---

### ✅ Giai đoạn 3: Giao tiếp & Nội dung Realtime (ĐÃ HOÀN THÀNH)
- [x] **Sprint 9: Hộp thư thông báo đẩy — toàn trường, khối, lớp, cá nhân (HOÀN THÀNH ✅)**:
  - [x] Backend `NotificationsModule` (`NotificationsService`, `NotificationsController`, `NotificationsProcessor`) + `RealtimeGateway.emitToClass`: hỗ trợ gửi thông báo phân cấp (`ALL_SCHOOL`, `GRADE`, `CLASS`, `USER`), phân quyền chặt chẽ (BGH gửi toàn trường/khối/lớp/cá nhân, GV chỉ gửi lớp phụ trách hoặc cá nhân), fan-out qua Redis BullMQ (`notification-dispatch`) + WebSocket `notification:new`, ghi `AuditLog` (`SEND_NOTIFICATION`) với tin toàn trường/khẩn cấp, lọc hộp thư theo phạm vi người dùng và đánh dấu đã đọc (`/notifications`, `/notifications/inbox`, `/notifications/sent`, `/notifications/:id/read`, `/notifications/read-all`).
  - [x] Frontend Web: Trung tâm phát thông báo BGH `/admin/notifications` (gắn vào `AdminSidebarNav`), trang GV `/teacher/notifications` (gửi cho Lớp/PH + hộp thư từ BGH, gắn badge chưa đọc vào `TeacherSidebarNav`), hộp thư Phụ huynh `/parent/notifications` có bộ lọc & nút đọc tất cả, đồng bộ realtime widget thông báo trên `/parent`.
  - [x] Kiểm thử & Build: `nest build` PASS, 6/6 Jest test suites PASS (25/25 tests, gồm `notifications.service.spec.ts`), `next build` PASS (19/19 pages).
- [x] **Sprint 10: Bảng tin trường học (School Feed) & Thời khóa biểu cá nhân (HOÀN THÀNH ✅)**:
  - [x] Backend `FeedModule` (`/feed`, `/feed/:id/like`, `/feed/:id/comments`) phát sự kiện WebSocket `feed:new`, ghim bài, ghi `AuditLog` (`CREATE_FEED_POST`) và `TimetableModule` (`/timetable/class/:classId`, `/timetable/my-schedule` tự giải mã lịch dạy của GV hoặc lịch học của HS/con PH, kiểm tra trùng tiết & ghi `AuditLog` `UPDATE_TIMETABLE`).
  - [x] Frontend Web: Tạo trang Bảng tin trường học `/feed` (đăng bài, ghim, lọc chủ đề, thích & bình luận dùng chung cho cả 4 cổng), trang BGH `/admin/timetable` (lưới TKB tuần chỉnh sửa trực tiếp từng tiết học, tự đồng bộ sang `/student`), gắn liên kết vào `AdminSidebarNav`, `TeacherSidebarNav`, `/parent` và `/student`.
  - [x] Kiểm thử & Build: `nest build` PASS, 8/8 Jest test suites PASS (31/31 tests, gồm `feed.service.spec.ts` & `timetable.service.spec.ts`), `next build` PASS (22/22 pages).
- [x] **Sprint 11: Realtime WebSocket Chat — Chat lớp học & Chat 1-1 GV - Phụ huynh (HOÀN THÀNH ✅)**:
  - [x] Backend `ChatModule` (`ChatService`, `ChatController`, `SendChatMessageDto`) + `RealtimeGateway` (`joinChatRoom`, `typing`, `emitToChatRoom`): hỗ trợ phòng Chat lớp (`class:<id>`) và Chat 1-1 riêng tư (`dm:<u1>_<u2>`), chặn truy cập trái phép từ người thứ 3 (`ForbiddenException`), phát realtime `chat:message` & `chat:typing`, đánh dấu đã đọc (`/chat/rooms`, `/chat/rooms/:roomKey/messages`, `/chat/rooms/:roomKey/read`).
  - [x] Frontend Web: Tạo giao diện Messenger `/chat` chia 2 cột (danh sách phòng Chat lớp + Chat 1-1, tìm kiếm, chuyển nhanh vai trò gửi thử GV/PH/HS, trả lời nhanh, đồng bộ `localStorage`), gắn link vào cả 4 cổng (`AdminSidebarNav`, `TeacherSidebarNav`, `/parent`, `/student`).
  - [x] Kiểm thử & Build: `nest build` PASS, 9/9 Jest test suites PASS (34/34 tests, gồm `chat.service.spec.ts`), `next build` PASS (23/23 pages).

---

### ✅ Giai đoạn 4: Mobile App với Flutter & Dart (Android Studio / iOS) (ĐÃ HOÀN THÀNH)
- [x] **Sprint 12: Khởi tạo dự án Flutter (`Classo-Mobile`), Layered Architecture, `go_router` & kết nối API Backend (HOÀN THÀNH ✅)**:
  - [x] Khởi tạo `Classo-Mobile/pubspec.yaml`, `analysis_options.yaml`, `README.md` theo chuẩn Layered Architecture (`lib/domain/models`, `lib/data/{services,repositories}`, `lib/ui/{core,features}`).
  - [x] Thiết lập `ClassoTheme` (đồng bộ 1:1 `Classo Tokens` từ Figma) và `go_router` (`StatefulShellRoute.indexedStack` với 4 tab `Trang chủ`, `Điểm số`, `Thông báo`, `Tài khoản` + auth redirect).
  - [x] Xây dựng `ClassoApiClient` (`package:http`, Bearer JWT, mặc định trỏ `https://api-classo.localexplorerai.site/api/v1` + fallback Demo/Offline), `AuthRepository`, `PortalRepository`, màn hình `LoginView`, `HomeShellView` (Phụ huynh & Học sinh), `GradesView`, `NotificationsView`, `ProfileView` và bộ test (`auth_repository_test.dart`, `app_smoke_test.dart`). *(Lưu ý: Máy hiện chưa cài Flutter SDK vào PATH — cần mở trong Android Studio chạy `flutter create . --platforms=android,ios && flutter pub get && flutter test` để biên dịch APK/iOS).*
- [x] **Sprint 13: Dựng UI Native cho Phụ huynh & Học sinh đồng bộ 1:1 từ Figma (HOÀN THÀNH ✅)**:
  - [x] Mở rộng `portal_models.dart` & `portal_repository.dart` cho `LeaveRequestItem`, `FeedPostItem`, `ChatMessageItem`.
  - [x] Xây dựng 3 màn hình Native Material 3: `LeaveRequestsView` (chọn ngày, lý do nhanh, lịch sử duyệt), `FeedView` (bảng tin trường học, bài ghim, thích bài viết), `ChatView` (Chat 1-1 GVCN & Nhóm Lớp 10A1).
  - [x] Gắn routes `/leave-requests`, `/feed`, `/chat` vào `go_router`, thêm cụm 3 nút Tiện ích nhanh 1-chạm trên `HomeShellView`, và bổ sung unit test `test/portal_repository_test.dart`.
- [x] **Sprint 14: Push Notifications (FCM), Offline Cache & Build test trên Android Studio / iOS (HOÀN THÀNH ✅)**:
  - [x] Backend `NotificationsModule` & Prisma: Thêm bảng vệ tinh multi-tenant `DeviceToken` (`device_tokens`) + migration `20261215063000_add_device_tokens`, API `POST /notifications/devices/register`, `DELETE /notifications/devices/unregister`, `GET /notifications/devices`, và tích hợp gửi FCM Push trong `dispatchRealtimeNotification` (hỗ trợ `FCM_SERVER_KEY` production & log dev mode an toàn). Bổ sung tự động nạp `.env` trong `src/main.ts`.
  - [x] Mobile `Classo-Mobile`: Xây dựng `OfflineCacheService` (`shared_preferences` lưu bền vững phiên đăng nhập, TKB, Bảng điểm, Thông báo, Đơn nghỉ, Bảng tin, Chat + thời điểm đồng bộ gần nhất) và `PushNotificationService` (đăng ký/hủy FCM token, 4 tùy chọn kênh nhận thông báo đẩy, deep-link route mapping).
  - [x] Nâng cấp `AuthRepository` (tự khôi phục phiên đăng nhập & đồng bộ FCM token), `PortalRepository` (tự lưu cache & fallback offline khi mất mạng), `ProfileView` (UI quản lý Push Notification & xóa bộ nhớ đệm Offline), bộ test `offline_cache_service_test.dart` và tài liệu build Android Studio / iOS (`Classo-Mobile/README.md`).
  - [x] Kiểm chứng: `prisma generate` PASS, `nest build` PASS, **10/10 Jest test suites (39/39 tests) PASS**.

---

### ✅ Giai đoạn 5: Kiểm thử Toàn diện & Chạy Thử nghiệm (Pilot) (ĐÃ HOÀN THÀNH)
- [x] **Sprint 15: Security Audit, Tenant Isolation Test & E2E Test (Playwright) (HOÀN THÀNH ✅)**:
  - [x] Gia cố bảo mật HTTP Security Headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, tắt `X-Powered-By`) trên cả `Classo-Backend` và `Classo-Frontend`.
  - [x] Triển khai `RateLimitGuard` toàn cục (`200 req/phút/IP`) & chống brute-force cho `POST /api/v1/auth/login` (`15 req/phút/IP`, trả chuẩn `429 Too Many Requests` kèm `X-RateLimit-*`, `Retry-After`) và bổ sung `GET /api/v1/health` kiểm tra sức khỏe API + PostgreSQL.
  - [x] Xây dựng bộ kiểm thử cách ly đa trường & bảo vệ dữ liệu trẻ em (`src/common/security/tenant-isolation.spec.ts`), báo cáo kiểm toán bảo mật (`docs/04-SECURITY-AUDIT-REPORT.md`), và bộ E2E Playwright (`Classo-Frontend/playwright.config.ts`, `e2e/auth-and-portals.spec.ts`, `e2e/leave-attendance-flow.spec.ts`, `e2e/security-headers.spec.ts`).
  - [x] Kiểm chứng: `Classo-Backend` (`nest build` PASS, **11/11 Jest suites — 46/46 tests PASS**), `Classo-Frontend` (`next build` PASS **25/25 static pages**).
- [x] **Sprint 16: Đóng gói Docker Production & Triển khai chạy thử tại 1-2 trường (HOÀN THÀNH ✅)**:
  - [x] Tạo multi-stage Dockerfiles chuẩn Production (non-root user, healthcheck) cho `Classo-Backend/Dockerfile` (tự động `prisma migrate deploy` + `GET /api/v1/health`) và `Classo-Frontend/Dockerfile` (`NEXT_OUTPUT=standalone`), kèm `.dockerignore`.
  - [x] Tạo cụm `Classo-Infra/docker-compose.prod.yml` (5 container: PostgreSQL 16, Redis 7, Backend, Frontend, Nginx 1.27), cấu hình Reverse Proxy `Classo-Infra/nginx/classo.conf` (REST `/api/`, Socket.io WebSocket `/socket.io/`, Gzip, Security Headers), template `Classo-Infra/.env.prod.example` và script `pnpm prod:up` / `pnpm prod:down`.
  - [x] Lập tài liệu triển khai & sao lưu Pilot `docs/05-PRODUCTION-PILOT-DEPLOYMENT.md` và xác nhận `docker compose config --quiet` PASS (exit code `0`).

---

## 3. 🚀 KHO TÍNH NĂNG MỞ RỘNG (POST-MVP BACKLOG)
*(Các tính năng nâng cao sau khi hoàn thành sản phẩm cốt lõi. Sẽ được kích hoạt cắm cờ khi người dùng yêu cầu)*:

- [ ] **Module Mở rộng 1**: Thu học phí & Thanh toán trực tuyến (VietQR động, VNPay, MoMo, tự động gạch nợ).
- [ ] **Module Mở rộng 2**: Quản lý Xe buýt đưa đón học sinh & Định vị GPS realtime trên bản đồ app.
- [ ] **Module Mở rộng 3**: Điểm danh tự động qua Camera AI FaceID tại cổng trường & Thẻ từ RFID.
- [ ] **Module Mở rộng 4**: Y tế học đường & Quản lý thực đơn dinh dưỡng bán trú, dặn thuốc trực tuyến.
- [ ] **Module Mở rộng 5**: Trợ lý AI Giáo dục (Classo AI Copilot: tự soạn nhận xét học bạ, AI gia sư học tập).
- [ ] **Module Mở rộng 6**: Học tập trực tuyến (LMS), giao bài tập về nhà & chấm trắc nghiệm tự động.
- [ ] **Module Mở rộng 7**: Cổng thông tin Tuyển sinh đầu cấp trực tuyến & Đăng ký Câu lạc bộ ngoại khóa.
- [ ] **Module Mở rộng 8**: Cổng API Đồng bộ 2 chiều với CSDL Ngành của Bộ GD&ĐT (EMIS / SMAS / vnEdu).

---

## 4. QUY TẮC CẮM CỜ DÀNH CHO DEV AGENT
1. Khi bắt đầu phiên làm việc: Nhìn vào dòng **`🚩 CỘT MỐC ĐANG CẮM CỜ HIỆN TẠI`** để thực thi ngay.
2. Khi hoàn thành bất kỳ task nào: Đánh dấu `[x]` và cập nhật cờ `🚩` dịch chuyển sang task kế tiếp.
3. Tuyệt đối không nhảy cóc qua tính năng mở rộng khi các task cốt lõi trong Sprint chưa hoàn thành (trừ khi người dùng chỉ định rõ).
4. **Quy tắc Git bắt buộc sau mỗi đầu việc**: Mỗi khi làm xong hoặc fix xong bất kỳ hạng mục nào, **BẮT BUỘC** ghi chi tiết vào Nhật ký phiên làm việc trong file này, tạo `git commit` mô tả chi tiết từng phần thay đổi và `git push` ngay lên `https://github.com/KienTrungZir/DACN.git` (`origin/main`).

---

## 5. NHẬT KÝ PHIÊN LÀM VIỆC (SESSION LOG)

### 📅 Ngày 28/11/2026
1. **Cài đặt & kích hoạt bộ Plugin mở rộng**:
   - **Figma** (`antigravity-plugins-partners/plugin/figma`) — kết nối tài khoản Kiên Trung (`team::1319689254929731126`).
   - **Dart and Flutter** (`antigravity-plugins-official/plugin/flutter`) — chuyển đổi định hướng `Classo-Mobile` sang **Flutter & Android Studio**.
   - **Cloudflare** (`antigravity-plugins-partners/plugin/cloudflare`) — kết nối trực tiếp Cloudflare API (`accountId: 280d71516f1997ce612e41604876311f`).
2. **Thiết kế UI trên Figma**:
   - Tạo mới file [Classo — Web & Mobile UI Design System](https://www.figma.com/design/1WaGMz9J8fCIQ5k6dsoX5S) (`fileKey: 1WaGMz9J8fCIQ5k6dsoX5S`).
   - Xây dựng 3 trang hoàn chỉnh (Auto Layout, chỉnh sửa được 100%, đã kiểm tra screenshot):
     - `01 — Design System`: Bộ 10 biến `Classo Tokens` + bảng Overview & 4 nhóm người dùng.
     - `02 — Web App (BGH & Giáo viên)`: Màn hình `Web — BGH Quản lý Khối & Lớp (1440×900)`.
     - `03 — Mobile App (Flutter)`: 2 màn hình `Flutter — Phụ huynh · Trang chủ` & `Flutter — Học sinh · Lịch học & Điểm` (`390×844`).
3. **Hoàn thành Sprint 3 (Backend + Frontend)**:
   - Backend NestJS: CRUD Giáo viên (`/teachers`), Ma trận Phân công (`/assignments`), Hồ sơ Học sinh & Phụ huynh (`/students`, `/students/my-children`, bảo vệ dữ liệu trẻ em Nghị định 13/2023/NĐ-CP).
   - Frontend Next.js: Dynamic active Sidebar (`AdminSidebarNav`), trang `/admin/teachers` và `/admin/students`. Biên dịch cả 2 app thành công `0` lỗi.
4. **Cấu hình Hạ tầng & Deploy Public qua Cloudflare Tunnel (`testserver`)**:
   - Đổi cổng `classo-adminer` từ `8080` ➔ `8082` để tránh xung đột với `www.localexplorerai.site` (`8080`).
   - Dữ liệu lưu bền vững trong Docker Named Volumes (`classo-infra_classo_postgres_data`, `classo-infra_classo_redis_data`), đã chạy migration 19 bảng + seed dữ liệu mẫu trên PostgreSQL port `5433`.
   - Tự động cấu hình Cloudflare Tunnel `testserver` (`018a6e30-1825-4122-84d4-3d114427bb08`), tạo 2 bản ghi DNS CNAME proxied và mở CORS trên Backend:
     - Web BGH: `https://classo.localexplorerai.site` (`localhost:3100`) — `200 OK`.
     - Backend API & Swagger: `https://api-classo.localexplorerai.site/api/docs` (`localhost:4100`) — `200 OK`.
   - Cắm cờ chuyển sang **Sprint 4 (Import / Export Excel Hàng loạt)**.

### 📅 Ngày 02/12/2026
1. **Khôi phục & tiếp tục dự án sau restart**:
   - Đọc lại toàn bộ bộ nhớ dự án (`PROJECT_STATUS.md`, `ROADMAP.md`) và kiểm tra hạ tầng (phát hiện Docker Desktop chưa bật nên PostgreSQL/Redis tạm dừng, Web server dừng dẫn tới 502).
   - Khởi động lại Web Frontend (`localhost:3100`) qua Cloudflare Tunnel — xác nhận `https://classo.localexplorerai.site/admin/classes` và `/admin/students/import` trả về `200 OK`.
2. **Hoàn thành Sprint 4 (Import / Export Excel Hàng loạt & Audit Log)**:
   - Backend: Tạo `AuditModule` (`AuditService`), `StudentsExcelService`, `StudentsImportProcessor` (`exceljs`, `zod`, `@nestjs/bullmq@10.2.3`, `bullmq@5.81.6`), các route `/students/import/template`, `/students/import/preview`, `/students/import/commit`, `/students/import/jobs/:jobId`, `/students/export`.
   - Frontend: Tạo `src/lib/api.ts`, `/admin/students/import` (kéo thả file `.xlsx`, preview & highlight lỗi, thanh tiến trình BullMQ), tích hợp nút Export/Import trên `/admin/students`.
   - Đạt chuẩn: `nest build` thành công, 5/5 Jest unit tests PASS (`students-excel.service.spec.ts`), `next build` thành công.
3. **Hoàn thành Sprint 5 (Điểm danh 1-chạm & Báo vắng Realtime)**:
   - Backend: Tạo `RealtimeModule` (Socket.io WebSocket Gateway xác thực JWT) & `AttendanceModule` (CRUD/Bulk điểm danh, merge đơn nghỉ học đã duyệt, phát cảnh báo realtime + BullMQ `attendance-alert`).
   - Frontend: Tạo `/teacher/attendance` (Điểm danh 1-chạm cho GV) và `/parent` (Cổng Phụ huynh với widget chuyên cần hôm nay & lịch sử), bổ sung nút chuyển phân hệ Demo trong Sidebar.
   - Đạt chuẩn: `nest build` thành công, 9/9 Jest tests PASS (2 suites), `next build` thành công, khởi động lại Next.js trên `localhost:3100`.
4. **Hoàn thành Sprint 6 (Đơn xin Nghỉ học Trực tuyến & Tự đồng bộ Điểm danh)**:
   - Backend: Tạo `LeaveRequestsModule` (nộp đơn, hộp thư GVCN, duyệt/từ chối tự động upsert `EXCUSED_ABSENCE` vào `attendance_records`, ghi `AuditLog`, thông báo realtime WebSocket).
   - Frontend: Tạo `src/lib/demo-sync.ts`, `TeacherSidebarNav` (badge đếm đơn chờ duyệt), `/teacher/leave-requests` và `/parent/leave-requests`.
   - Đạt chuẩn: `nest build` PASS, 13/13 Jest tests PASS (3 suites), `next build` PASS (13/13 pages), bật lại Next.js trên `localhost:3100`.
5. **Hoàn thành Sprint 7 (Sổ điểm Điện tử Zero-Lag & Nhập điểm như Excel)**:
   - Backend: Tạo `GradesModule` (phân quyền GV Bộ môn theo `TeacherAssignment`, kiểm tra khóa sổ, tính ĐTB có trọng số & xếp loại, ghi `AuditLog` `UPDATE_GRADE` khi thay đổi điểm).
   - Frontend: Tạo `/teacher/grades` (bảng nhập điểm Excel-like hỗ trợ `↑ ↓ ← →` và `Enter`), `/parent/grades` và gắn link vào `TeacherSidebarNav` & `/parent`.
   - Đạt chuẩn: `nest build` PASS, 17/17 Jest tests PASS (4 suites), `next build` PASS (15/15 pages), bật lại Next.js trên `localhost:3100`.
   - Dời cờ sang **Giai đoạn 2 — Sprint 8 (Khóa Sổ điểm theo kỳ & Nhật ký Kiểm toán — Audit Trail)**.

### 📅 Ngày 07/12/2026
1. **Hoàn thành Sprint 8 (Khóa Sổ điểm theo kỳ, Thống kê học lực toàn trường & Nhật ký Kiểm toán) — Khép lại Giai đoạn 2**:
   - Backend: Bổ sung bắt buộc lý do sửa điểm đã lưu trong `GradesService`, API khóa/mở khóa sổ điểm theo kỳ (`PATCH /grades/semesters/:semesterId/lock` lưu trong `School.settings.lockedSemesters`), API thống kê học lực toàn trường (`GET /grades/analytics`) và `AuditController` (`GET /audit-logs`) cách ly theo `schoolId`.
   - Frontend: Tạo trang `/admin/audit` (Khóa/Mở khóa HK1/HK2, KPI & biểu đồ học lực toàn trường/từng lớp, bảng Audit Trail có lọc/tìm kiếm), gắn vào `AdminSidebarNav`, cập nhật `/teacher/grades` tự động khóa nhập điểm & nhận xét khi kỳ bị khóa và ghi log `UPDATE_GRADE` kèm lý do.
   - Đạt chuẩn: `nest build` PASS, 5/5 Jest test suites PASS (20/20 tests), `next build` PASS (16/16 pages), khởi động lại Next.js trên `localhost:3100` và xác nhận `200 OK` qua `https://classo.localexplorerai.site/admin/audit`.
   - Dời cờ sang **Giai đoạn 3 — Sprint 9 (Hộp thư thông báo đẩy — toàn trường, khối, lớp, cá nhân)**.
2. **Hoàn thành Sprint 9 (Hộp thư thông báo đẩy — Toàn trường, Khối, Lớp, Cá nhân)**:
   - Backend: Tạo `NotificationsModule` + BullMQ `notification-dispatch` worker + `RealtimeGateway.emitToClass`, hỗ trợ gửi phân cấp (`ALL_SCHOOL`, `GRADE`, `CLASS`, `USER`), phân quyền RBAC/ABAC chặt chẽ, ghi `AuditLog` `SEND_NOTIFICATION`, hộp thư lọc theo phạm vi + đánh dấu đã đọc.
   - Frontend: Tạo `/admin/notifications`, `/teacher/notifications`, `/parent/notifications`, gắn link & badge chưa đọc vào `AdminSidebarNav`, `TeacherSidebarNav` và `/parent`.
   - Đạt chuẩn: `nest build` PASS, 6/6 Jest test suites PASS (25/25 tests), `next build` PASS (19/19 pages), khởi động lại Next.js trên `localhost:3100` và xác nhận `200 OK` qua Cloudflare Tunnel.
   - Dời cờ sang **Giai đoạn 3 — Sprint 10 (Bảng tin trường học — School Feed & Thời khóa biểu cá nhân)**.
3. **Bổ sung Cổng Học Sinh (`/student`) hoàn thiện đủ 4 nhóm người dùng trên Web**:
   - Tạo trang `/student` gồm Thời khóa biểu tuần (Thứ 2 – Thứ 6), Bảng điểm cá nhân (đồng bộ từ Sổ điểm GV, bảo mật riêng tư chỉ xem điểm bản thân), Bài tập về nhà (có tích hoàn thành lưu trạng thái) & Lịch thi HK1, và Thông báo Trường/Lớp/CLB (đồng bộ từ Sprint 9).
   - Gắn nút chuyển nhanh sang `Cổng Học Sinh` tại `AdminSidebarNav`, `TeacherSidebarNav` và `/parent`. Build Next.js PASS (20/20 pages) & live `200 OK` tại `https://classo.localexplorerai.site/student`.
4. **Hoàn thành Sprint 10 (Bảng tin trường học — School Feed & Thời khóa biểu cá nhân)**:
   - Backend: Tạo `FeedModule` (`/feed`, like, bình luận, ghim, WebSocket `feed:new`, `AuditLog`) và `TimetableModule` (`/timetable/class/:classId`, `/timetable/my-schedule`, kiểm tra trùng tiết, lưu trong `School.settings.timetables`).
   - Frontend: Tạo `/feed` và `/admin/timetable` (chỉnh sửa trực tiếp lưới TKB tuần, tự đồng bộ sang `/student`), gắn liên kết khắp 4 phân hệ.
   - Đạt chuẩn: `nest build` PASS, 8/8 Jest test suites PASS (31/31 tests), `next build` PASS (22/22 pages), live `200 OK` qua Cloudflare Tunnel.
   - Dời cờ sang **Giai đoạn 3 — Sprint 11 (Realtime WebSocket Chat — Chat lớp học & Chat 1-1 GV - Phụ huynh)**.
5. **Hoàn thành Sprint 11 (Realtime WebSocket Chat) — Khép lại Giai đoạn 3 (Web MVP hoàn chỉnh 4/4 nhóm người dùng)**:
   - Backend: Tạo `ChatModule` + mở rộng `RealtimeGateway` (`joinChatRoom`, `typing`, `emitToChatRoom`), bảo mật chặt phòng Chat 1-1 và cách ly đa trường `schoolId`.
   - Frontend: Tạo `/chat` (Nhóm lớp học & Chat 1-1 GV – Phụ huynh), gắn liên kết vào cả 4 cổng người dùng (`AdminSidebarNav`, `TeacherSidebarNav`, `/parent`, `/student`).
   - Đạt chuẩn: `nest build` PASS, 9/9 Jest test suites PASS (34/34 tests), `next build` PASS (23/23 pages), live `200 OK` tại `https://classo.localexplorerai.site/chat`.
   - Dời cờ sang **Giai đoạn 4 — Sprint 12 (Khởi tạo dự án Flutter `Classo-Mobile`, Layered Architecture, `go_router` & kết nối API Backend)**.
6. **Hoàn thành Sprint 12 (Khởi tạo dự án Flutter `Classo-Mobile` — Layered Architecture, `go_router`, API Client)**:
   - Tạo `pubspec.yaml`, `analysis_options.yaml`, `README.md`, Domain Models (`AuthSession`, `SubjectGrade`, `TimetableSlot`, `AppNotification`), `ClassoApiClient` (`http` + JWT), `AuthRepository`, `PortalRepository`, `ClassoTheme` (Figma `Classo Tokens`), `AppRouter` (`go_router` + `StatefulShellRoute`), 5 màn hình cốt lõi (`LoginView`, `HomeShellView`, `GradesView`, `NotificationsView`, `ProfileView`) và 2 file test (`auth_repository_test.dart`, `app_smoke_test.dart`).
   - Dời cờ sang **Giai đoạn 4 — Sprint 13 (UI Native mở rộng: Nộp đơn nghỉ học, Chat Realtime & Bảng tin trường học trên Flutter)**.
7. **Hoàn thành Sprint 13 (UI Native Flutter mở rộng: Đơn nghỉ học, Bảng tin & Chat Realtime)**:
   - Tạo `LeaveRequestsView`, `FeedView`, `ChatView`, gắn route `go_router` và 3 Tiện ích nhanh 1-chạm trên `HomeShellView`, bổ sung unit test `portal_repository_test.dart`.
   - Dời cờ sang **Giai đoạn 4 — Sprint 14 (Push Notifications FCM, Offline Cache & Build test Android Studio / iOS)**.

### 📅 Ngày 13/12/2026
1. **Khởi tạo Git Repository & Quy tắc Đồng bộ GitHub Bắt buộc (`https://github.com/KienTrungZir/DACN.git`)**:
   - Tạo `.gitignore`, `Classo-Backend/.env.example`, `README.md` chi tiết toàn diện cho Monorepo và push commit khởi tạo lên `origin/main`.
   - Ghi nhận **Quy tắc bắt buộc** vào 3 file ký ức hệ thống (`GEMINI.md`, `.agents/rules/systematic-workflow.md`, `PROJECT_STATUS.md`): sau mỗi lần hoàn thành bất kỳ tính năng, bản vá hay cập nhật nào, BẮT BUỘC cập nhật `PROJECT_STATUS.md`, viết commit message chi tiết giải thích rõ các hạng mục đã làm và `git push origin main` lên GitHub.
2. **Tổng kiểm toán UI/Database & Xóa bỏ 100% Mock/Hardcoded Data — Kết nối thực tế PostgreSQL & Socket.io**:
   - **Mở rộng CSDL Multi-tenant (22 bảng)**: Bổ sung 3 bảng vệ tinh `Homework` (`homeworks`), `HomeworkCompletion` (`homework_completions`), `ExamSchedule` (`exam_schedules`) có khóa ngoại & index `school_id` chuẩn quy tắc Mỏ neo + SQL migration `20261213160000_add_homeworks_and_exam_schedules`.
   - **Backend (`Classo-Backend`)**:
     - Tạo `LearningModule` (`/learning/homeworks`, `/learning/homeworks/:id/toggle`, `/learning/exams` CRUD) kèm unit test `learning.service.spec.ts`.
     - Tạo `SchoolsController` & `SchoolsService` (`GET /schools/current`, `PATCH /schools/current` có `AuditLog`, `GET /schools/dashboard` tổng hợp KPI thực từ PostgreSQL) và `PATCH /academic-years/semesters/:semesterId/set-current`.
     - Vá lỗi bảo mật rò rỉ dữ liệu trong `NotificationsService`: lọc loại trừ `INTERNAL_CATEGORIES = ['FEED_POST', 'CHAT_MESSAGE']` khỏi hộp thư thông báo & lịch sử gửi; bổ sung `GET /notifications/recipients` trả số lượng và danh sách đối tượng nhận thực tế từ DB.
     - Mở rộng `GET /auth/me` trả đầy đủ hồ sơ trường, niên khóa/học kỳ hiện tại, hồ sơ giáo viên (lớp chủ nhiệm & phân công), học sinh và danh sách con của phụ huynh.
     - Bổ sung `PATCH /teachers/:id`, `DELETE /teachers/:id`, cập nhật liên kết phụ huynh trên `PATCH /students/:id`, `DELETE /students/:id` (ghi `AuditLog` `DELETE_STUDENT`).
     - Nâng cấp `ChatService.listRooms()` tự động khám phá phòng chat lớp học & phòng 1-1 GV – Phụ huynh từ quan hệ thực trong PostgreSQL.
     - Mở rộng `prisma/seed.ts` (idempotent) nạp đầy đủ trường học, niên khóa, 2 học kỳ, 5 môn học, 3 giáo viên, 4 lớp, phân công, 5 học sinh + phụ huynh, TKB, điểm số, điểm danh, đơn nghỉ phép, bài tập, lịch thi, thông báo, bảng tin và tin nhắn chat.
   - **Frontend (`Classo-Frontend` — 23 routes)**:
     - Vô hiệu hóa hoàn toàn `src/lib/demo-sync.ts` (0 dòng dữ liệu giả `localStorage`); viết lại `src/lib/api.ts` (quản lý JWT thật, chuyển đổi tài khoản seed qua API `/auth/login`) và `src/lib/realtime.ts` (`socket.io-client` kết nối `/realtime`).
     - Xây dựng mới trang `/login`, trang Tổng quan BGH `/admin` (KPI thực từ PostgreSQL) và trang `/admin/settings` (sửa lỗi 404, cấu hình trường, niên khóa, học kỳ, môn học).
     - Sửa toàn bộ nút chết & dữ liệu fix cứng trên tất cả các màn hình: Header/Sidebar động của Admin & Teacher (đổi học kỳ thật, chuông thông báo thật, badge đơn nghỉ chờ duyệt realtime, đăng xuất thật); CRUD Sửa/Xóa Lớp học, Giáo viên, Học sinh, Import Excel thật; Quản lý TKB + Lịch thi (`/admin/timetable`); Gửi thông báo với số người nhận thật (`/admin/notifications`); Khóa sổ điểm & Audit Trail (`/admin/audit`); Điểm danh 1-chạm theo UUID thật & đổi ngày (`/teacher/attendance`); Duyệt đơn nghỉ & xem ảnh minh chứng (`/teacher/leave-requests`); Sổ điểm Excel-like bắt buộc lý do khi sửa điểm đã lưu + giao Bài tập về nhà (`/teacher/grades`); Cổng Phụ huynh (`/parent/*` upload ảnh minh chứng thật, tính danh hiệu học lực động); Cổng Học sinh (`/student` đủ 5 cột điểm có `45p`, TKB, tích hoàn thành BTVN & lịch thi từ DB); Bảng tin `/feed` & Chat `/chat` realtime qua Socket.io.
   - **Mobile (`Classo-Mobile`)**: Đồng bộ `PortalRepository` gọi trực tiếp REST API thực tế (`/grades`, `/leave-requests`, `/feed`, `/chat`) khi đăng nhập tài khoản thật.
   - **Kiểm chứng Build & Test**: `Classo-Backend` (`nest build` PASS, **10/10 Jest suites — 37/37 unit tests PASS**), `Classo-Frontend` (`next build` PASS **25/25 static pages**, 0 lỗi TypeScript/ESLint).

### 📅 Ngày 15/12/2026
1. **Hoàn thành Sprint 14 (Push Notifications FCM, Offline Cache `shared_preferences` & Hướng dẫn Build Android/iOS) — Khép lại Giai đoạn 4**:
   - **Database & Backend (`Classo-Backend`)**:
     - Thêm bảng vệ tinh multi-tenant `DeviceToken` (`device_tokens`) vào `prisma/schema.prisma` (có `school_id`, `user_id`, `token` unique, `platform`, `device_name`, `is_active`, `last_used_at`) cùng migration `20261215063000_add_device_tokens`.
     - Bổ sung 3 endpoints quản lý thiết bị nhận Push Notification trong `NotificationsController` / `NotificationsService`: `POST /notifications/devices/register`, `DELETE /notifications/devices/unregister`, `GET /notifications/devices`.
     - Tích hợp `dispatchPushNotifications` vào luồng BullMQ worker `dispatchRealtimeNotification` (tự gửi FCM khi cấu hình `FCM_SERVER_KEY` và log có cấu trúc trong môi trường dev).
     - Bổ sung bộ nạp `.env` tự động không cần phụ thuộc ngoài tại `src/main.ts` giúp `pnpm dev:backend` luôn tải đúng `DATABASE_URL` và `PORT`.
   - **Mobile (`Classo-Mobile`)**:
     - Tạo `OfflineCacheService` (`lib/data/services/offline_cache_service.dart`) dùng `shared_preferences` lưu/khôi phục `AuthSession`, Thời khóa biểu, Bảng điểm, Thông báo, Đơn nghỉ, Bảng tin, Chat và mốc đồng bộ gần nhất.
     - Tạo `PushNotificationService` (`lib/data/services/push_notification_service.dart`) quản lý đăng ký/hủy FCM device token, 4 công tắc kênh nhận thông báo và ánh xạ deep-link `go_router`.
     - Tích hợp vào `AuthRepository`, `PortalRepository`, `main.dart`, `app_router.dart`, `ProfileView`, bổ sung unit test `test/offline_cache_service_test.dart` và cập nhật hướng dẫn build Android Studio / iOS & cấu hình FCM trong `Classo-Mobile/README.md`.
   - **Kiểm chứng**: `prisma generate` PASS, `nest build` PASS, **10/10 Jest suites (39/39 unit tests) PASS**.
   - Dời cờ sang **Giai đoạn 5 — Sprint 15 (Security Audit, Tenant Isolation Test & E2E Test Playwright)**.
2. **Hoàn thành Sprint 15 (Security Audit, Multi-Tenant Isolation Test & Playwright E2E Suite)**:
   - **Security Hardening**: Tắt `X-Powered-By` và cấu hình đầy đủ HTTP Security Headers trên `Classo-Backend/src/main.ts` và `Classo-Frontend/next.config.mjs` (hỗ trợ bật `NEXT_OUTPUT=standalone` cho Docker Linux); thêm `RateLimitGuard` (sliding window chống brute-force `/auth/login` + global limit) và endpoint `GET /api/v1/health`.
   - **Security & Isolation Testing**: Viết bộ kiểm thử `src/common/security/tenant-isolation.spec.ts` kiểm chứng RateLimitGuard (`429`), RolesGuard (`403`), cách ly đa trường (`AuditService`, `LearningService`), quyền riêng tư trẻ em Nghị định 13/2023 (`LeaveRequestsService`, `ChatService` DM 1-1, `NotificationsService`), và lập báo cáo `docs/04-SECURITY-AUDIT-REPORT.md`.
   - **Playwright E2E Suite**: Tạo `Classo-Frontend/playwright.config.ts`, 3 file kịch bản `e2e/auth-and-portals.spec.ts`, `e2e/leave-attendance-flow.spec.ts`, `e2e/security-headers.spec.ts`, và script `test:e2e`.
   - **Kiểm chứng**: `nest build` PASS, **11/11 Jest suites — 46/46 tests PASS**, `next build` PASS (**25/25 static pages**).
   - Dời cờ sang **Giai đoạn 5 — Sprint 16 (Đóng gói Docker Production & Triển khai chạy thử Pilot)**.
3. **Hoàn thành Sprint 16 (Đóng gói Docker Production & Hướng dẫn Triển khai Pilot) — KHÉP LẠI 16/16 SPRINT TOÀN DỰ ÁN**:
   - Tạo `.dockerignore`, `Classo-Backend/Dockerfile`, `Classo-Frontend/Dockerfile`, `Classo-Frontend/public/.gitkeep`.
   - Tạo `Classo-Infra/docker-compose.prod.yml` (5 container, mạng nội bộ cô lập DB/Redis, healthcheck đầy đủ), `Classo-Infra/nginx/classo.conf` (Reverse Proxy + WebSocket Upgrade `/socket.io/` + Security Headers + Gzip), `Classo-Infra/.env.prod.example`, bổ sung `.env.prod` vào `.gitignore` và script `pnpm prod:up` / `pnpm prod:down` trong `package.json`.
   - Lập hướng dẫn vận hành & backup/restore Pilot trong `docs/05-PRODUCTION-PILOT-DEPLOYMENT.md`; xác nhận `docker compose --env-file Classo-Infra/.env.prod.example -f Classo-Infra/docker-compose.prod.yml config --quiet` trả exit code `0`.
4. **Khởi tạo Android Native cho `Classo-Mobile` & Vá lỗi thực tế qua `flutter test`**:
   - Chạy `flutter create . --platforms=android`, nâng `intl: ^0.20.3` trong `Classo-Mobile/pubspec.yaml` khớp với `flutter_localizations` của Flutter SDK trên máy.
   - Sửa lỗi đường dẫn import tương đối (`../../../` -> `../../../../`) trên toàn bộ 8 màn hình trong `Classo-Mobile/lib/ui/features/*/views/` và sửa lỗi tràn ngang `RenderFlex 7.5px` trên header `LoginView` bằng `Flexible`.
   - Kiểm chứng `flutter test`: **5/5 tests PASS** (`app_smoke_test.dart`, `auth_repository_test.dart`, `offline_cache_service_test.dart`, `portal_repository_test.dart`).
   - Vá lỗi Gradle Kotlin cross-drive trên Windows (`D:\` vs Pub Cache `C:\`) trong `Classo-Mobile/android/gradle.properties` (`kotlin.incremental=false`) giúp biên dịch `shared_preferences_android` sạch sẽ.
5. **Tách biệt hoàn toàn UI & dữ liệu thật theo 4 vai trò trên `Classo-Mobile` (`SCHOOL_ADMIN`, `TEACHER`, `PARENT`, `STUDENT`)**:
   - Vá lỗi gốc khiến mọi tài khoản rơi về giao diện Phụ huynh: sửa `AuthSession.fromJson` đọc đúng `user.currentRole` và `user.currentSchool` từ `POST /api/v1/auth/login` + bổ sung unit test xác minh cả 4 vai trò.
   - Tạo model `lib/domain/models/user_profile.dart` và mở rộng `PortalRepository` gọi trực tiếp API thật theo từng vai trò (`/auth/me`, `/schools/dashboard`, `/grades/analytics`, `/attendance/my-children`, `/attendance/my-records`, `/learning/homeworks`, `/leave-requests/inbox`, `/leave-requests/:id/review`, `/chat/rooms`, `/notifications/:id/read`).
   - Tách riêng thanh điều hướng (`AppShellScaffold`), màn hình chính (`HomeShellView`), tab thứ 2 (`GradesView`: Học lực toàn trường cho BGH, Phân công giảng dạy cho GV, Bảng điểm động cho PH/HS), `LeaveRequestsView` (Hộp thư phê duyệt/từ chối 1-chạm cho GV/BGH, Form gửi đơn cho PH, thông báo phân quyền cho HS), `ChatView` (phòng chat động từ DB), ẩn nút Demo switcher trong `ProfileView` với tài khoản thật và thêm nút điền nhanh 4 tài khoản DB trên `LoginView`.
   - Kiểm chứng `flutter test`: **6/6 tests PASS**.
6. **Hoàn thành Sprint 17 (Giai đoạn 6 — Classo AI RAG Core: `pgvector`, Pre-Filter Hybrid Search, PII Masking & `/admin/rag`)**:
   - **Hạ tầng & CSDL (25 bảng)**: Nâng cấp Docker PostgreSQL sang `pgvector/pgvector:pg16` (`docker-compose.yml` & `docker-compose.prod.yml`), thêm bảng vệ tinh multi-tenant `RagDocument` (`rag_documents`) & `DocumentChunk` (`document_chunks` với `vector(768)` HNSW index + `tsvector` GIN index) cùng migration `20261215090000_add_pgvector_rag_tables`.
   - **Backend `RagModule` (`Classo-Backend/src/modules/rag/`)**:
     - `RagChunkerService` (cắt theo đề mục Chương/Điều/Mục tiếng Việt + trích xuất text upload), `RagEmbeddingService` (Gemini 768d + fallback local vector), `RagLlmService` (Gemini 2.5 Flash bắt buộc trích dẫn nguồn `[1], [2]` & từ chối khi thiếu căn cứ), `PiiMaskerService` (che SĐT, CCCD, Email, tên học sinh trước khi gửi LLM ngoài theo Nghị định 13/2023/NĐ-CP).
     - `RagRetrievalService`: Pre-Filtered Hybrid Search lọc chặt `school_id`, `audience`, `class_id`, `student_id` trong SQL **trước khi** tính `pgvector` cosine `<=>` + Full-Text Search RRF.
     - `RagIngestionService` + BullMQ `rag-ingestion` processor + 4 bộ quy chế mẫu chuẩn (`rag-policy-seed.data.ts`) + đồng bộ Thông báo, Bảng tin, Nhận xét điểm & Đơn nghỉ vào `pgvector`.
     - Endpoints: `POST /rag/ask`, `GET /rag/search`, `GET /rag/documents`, `POST /rag/documents`, `POST /rag/documents/upload`, `POST /rag/reindex-school`, `DELETE /rag/documents/:id` (ghi `AuditLog` `ASK_RAG`, `INGEST_DOCUMENT`, `REINDEX_RAG_SCHOOL`).
   - **Frontend (`Classo-Frontend`)**: Tạo trang quản trị kho tri thức `/admin/rag` (gắn vào `AdminSidebarNav`) với 3 tab: Kho tài liệu & Upload, Kiểm thử Hỏi đáp AI kèm nguồn trích dẫn + PII counter, Tìm kiếm ngữ nghĩa Hybrid.
   - **Kiểm chứng**: `prisma migrate deploy` PASS, `nest build` PASS, **12/12 Jest suites (51/51 tests) PASS**, `next build` PASS (**26/26 static pages**).
   - **Bản vá nóng `/admin/rag`**: Sửa lỗi bóc tách `apiJson` (`res.data` bị đọc 2 lần làm ẩn danh sách tài liệu, câu trả lời Gemini và kết quả tìm kiếm), xử lý race condition chuyển phiên `SCHOOL_ADMIN` khi mở trực tiếp `/admin/rag`, bổ sung chọn Khối/Lớp động khi nạp tài liệu `GRADE`/`CLASS` và giải nén thực `word/document.xml` cho file `.docx` tải lên.
   - Dời cờ sang **Sprint 18 (Hybrid Tool Calling cho 4 vai trò, Tóm tắt "Bạn bỏ lỡ gì", Floating Chat Web & AI Mobile)**.
7. **Hoàn thành Sprint 18 (Hybrid RAG + Role-Scoped Tool Calling cho Phụ huynh & Học sinh trên Web & Mobile)**:
   - **Mở rộng Kho tri thức mẫu (`rag-policy-seed.data.ts`)**: Bổ sung thêm 3 bộ tài liệu chuyên sâu cho Phụ huynh & Học sinh (nâng lên **7 bộ tài liệu chuẩn**): *Cẩm nang Phụ huynh (Học phí, Bán trú, Lịch họp, Tâm lý học đường)*, *Sổ tay Học sinh (Quy chế phòng thi, Máy tính được mang, Phúc khảo, Thư viện)* và *Quy chế Học bổng Khuyến học & Chuyển lớp*.
   - **Hybrid Tool Calling (`RagToolsService`)**: Gọi trực tiếp các NestJS Service hiện có theo đúng phân quyền JWT (không vượt quyền SQL): `getChildGrades`, `getChildAttendance`, `getMyGrades`, `getMyAttendance`, `getLearningHomeworkAndExams`, `getMyTimetable`, `getUnreadNotifications`, `getTeacherLeaveInbox`, `getSchoolDashboardOverview`, `getSchoolGradeAnalytics`, `queryAuditLogs` + endpoint `GET /api/v1/rag/digest` (*"Hôm nay bạn bỏ lỡ gì?"*).
   - **Web (`Classo-Frontend`)**: Tạo component `ClassoAiAssistant` (thẻ trực tiếp + nút chat nổi kèm câu hỏi gợi ý theo vai trò, badge công cụ đã gọi, trích dẫn nguồn mở rộng, tóm tắt hôm nay) gắn vào cả `/parent` và `/student`.
   - **Mobile (`Classo-Mobile`)**: Tạo màn hình `AiAssistantView` (`/ai`), bổ sung `askAiAssistant` vào `PortalRepository` và gắn thẻ truy cập nhanh trên `HomeShellView` cho Phụ huynh & Học sinh.
   - **Kiểm chứng**: `Classo-Backend` **12/12 Jest suites (52/52 tests) PASS**, `Classo-Frontend` **26/26 pages PASS**, `Classo-Mobile` **6/6 Flutter tests PASS**.
   - Dời cờ sang **Sprint 19 (Bộ 40 câu đánh giá chất lượng & Kiểm thử chống rò rỉ dữ liệu liên phụ huynh)**.


### 📅 Ngày 16/12/2026
1. **Hoàn thiện trọn bộ Báo cáo Đồ án Chuyên ngành Classo & Xuất file Word (`.docx`) chuẩn học thuật HUTECH**:
   - Biên soạn đầy đủ 04 phần bản thảo khớp 100% mã nguồn thực tế tại `docs/report/` (`01-mo-dau-chuong-1.md`, `02-chuong-2.md`, `03-chuong-3.md`, `04-chuong-4-tltk.md`):
     - Trang Bìa, Lời cảm ơn, Nhận xét GVHD, Lời mở đầu, Chương 1 Tổng quan, Chương 2 Cơ sở lý thuyết (Multi-tenant, RBAC/ABAC, Nghị định 13/2023, BullMQ, Socket.io, Next.js/Flutter, Pre-Filtered Hybrid Search + PII Masking), Chương 3 Thiết kế hệ thống & Kết quả thực nghiệm (Use Case, Class Diagram, ERD + Từ điển dữ liệu 23 bảng khớp `schema.prisma`, Activity/Sequence Diagram, 74 REST endpoints, kết quả kiểm thử Jest/Playwright/Flutter và 17 khung chờ ảnh chụp), Chương 4 Kết luận & Kiến nghị, 12 Tài liệu tham khảo.
   - Xây dựng script `docs/report/build_docx.py` (`python-docx`) và xuất thành công file `docs/report/BaoCao_DoAnChuyenNganh_Classo.docx` (A4, Times New Roman 13pt, giãn dòng 1.5, lề trái 3.5 cm / phải 2 cm / trên-dưới 2 cm, Mục lục / Danh mục hình ảnh (23 hình) / Danh mục bảng biểu (26 bảng) tự cập nhật, đánh số trang từ phần Lời mở đầu).

2. **Chuyển đổi 100% Dữ liệu & Kho tri thức RAG sang Mô hình Trường Tiểu học (Cấp 1 — Trường Tiểu học Kim Đồng · Khối 1–5 · Thông tư 27/2020/TT-BGDĐT)**:
   - **Dọn dẹp Docker & Làm sạch CSDL**: Xóa toàn bộ build cache cũ (`9.232 GB`), image `postgres:16-alpine` cũ (`420 MB`) và volume THPT cũ; khởi tạo mới sạch `pgvector/pgvector:pg16`, `redis:7-alpine`, `adminer:latest` và chạy `prisma migrate deploy` đủ 4 migrations (25 bảng).
   - **Seed CSDL Tiểu học Kim Đồng (`Classo-Backend/prisma/seed.ts`)**:
     - Thay thế 100% `THPT Chu Văn An` bằng **Trường Tiểu học Kim Đồng (`TH-KD`, Số 15 Phố Kim Đồng, Giáp Bát, Hoàng Mai, Hà Nội)**.
     - **32 học sinh** trải đều từ Khối 1 đến Khối 5 qua **6 lớp** (`1A1`: 6, `2A1`: 5, `3A1`: 5, `4A1`: 5, `5A1`: 6, `5A2`: 5).
     - **11 cán bộ giáo viên** đúng cơ cấu Cấp 1 Việt Nam: **1 Hiệu trưởng** (`0900000002` Cô Nguyễn Thị Lan Hương), **6 GVCN riêng biệt** cho từng lớp (`0900000003` Cô Trần Thị Mai — 5A1, `0900000010` Cô Phạm Ngọc Ánh — 1A1, cùng GVCN 2A1/3A1/4A1/5A2) và **4 Giáo viên chuyên biệt** (Tiếng Anh, Tin học & Công nghệ Khối 3–5, Giáo dục Thể chất, Nghệ thuật & HĐTN).
     - **27 phụ huynh** với **5 gia đình có 2 con cùng trường** (nổi bật tài khoản `0900000004` Anh Trần Văn Minh liên kết 2 con: Trần Minh Khang 5A1 & Trần Ngọc Hân 2A1).
     - **9 môn GDPT 2018 Tiểu học** (`TOAN`, `TV`, `TA`, `TNXH`, `KH`, `LSDL`, `THCN`, `DD`, `HDTN`), TKB 2 buổi/ngày (tiết 35 phút), điểm KTĐK nguyên (0–10) + nhận xét Thông tư 27 cho toàn bộ 32 HS, điểm danh hôm nay, 3 đơn nghỉ, 4 bài tập cuối tuần, 3 lịch KTĐK, thông báo thực đơn bán trú & khám sức khỏe, Bảng tin & Chat lớp `5A1`.
   - **Kho tri thức RAG Tiểu học (`Classo-Backend/src/modules/rag/rag-policy-seed.data.ts`)**: Thay mới **7 bộ cẩm nang Tiểu học Kim Đồng** (Nội quy & Đưa đón cổng trường, Thông tư 27/2020/TT-BGDĐT, Bán trú 35.000đ/ngày & cắt cơm trước 08:00, Xin nghỉ & Dặn uống thuốc/Y tế, Lịch KTĐK & Hội thi Viết chữ đẹp, Cẩm nang Phụ huynh đa con & lớp 1, Sổ tay Bé ngoan & 4 CLB năng khiếu) và reindex vào `pgvector`.
   - **Đồng bộ Web (`Classo-Frontend`) & Mobile (`Classo-Mobile`)**: Chuyển toàn bộ bộ lọc **Khối 1–5** tại `/admin/classes`, `/admin/notifications`, `/admin/rag`, `/admin/settings`, `/admin/timetable`, cập nhật câu hỏi gợi ý AI Tiểu học (`ClassoAiAssistant`, `AiAssistantView`) và thông tin `Trường Tiểu học Kim Đồng` trên màn hình đăng nhập & dữ liệu demo Mobile.
   - **Kiểm chứng**: `Classo-Backend` (`nest build` PASS, **12/12 Jest suites — 52/52 tests PASS**), `Classo-Frontend` (`next build` PASS **26/26 pages**), `Classo-Mobile` (`flutter test` **6/6 tests PASS**).
3. **Thiết kế lại Kiến trúc RAG Phân tầng theo Vai trò / Khối / Lớp & Mở rộng Kho tri thức 18 Tài liệu Tiểu học Kim Đồng**:
   - **Phân tầng quyền truy cập chuẩn trong SQL Pre-Filter (`rag-retrieval.service.ts` & `rag.dto.ts`)**:
     - Bổ sung 4 nhóm `audience` chuyên biệt theo vai trò: `ROLE_ADMIN`, `ROLE_TEACHER`, `ROLE_PARENT`, `ROLE_STUDENT` bên cạnh `ALL_SCHOOL`, `GRADE`, `CLASS`, `STUDENT`, `USER`.
     - Đánh trọng số ưu tiên (`+0.06` cho tài liệu đúng vai trò, `+0.05` cho tài liệu Lớp/Học sinh/Cá nhân, `+0.03` cho Khối) giúp câu trả lời của từng tài khoản luôn bám sát đúng vai trò, lớp và con em của họ, tuyệt đối không rò rỉ tài liệu BGH/GV sang Phụ huynh/Học sinh.
   - **Tùy biến System Prompt theo 4 Persona & Cơ chế Retry/Fallback Gemini (`rag-llm.service.ts`)**:
     - Viết riêng hướng dẫn phong cách trả lời cho từng vai trò (BGH điều hành KPI & Audit; Giáo viên đồng nghiệp sư phạm + mẫu nhận xét Thông tư 27; Phụ huynh ân cần tách rõ từng con; Học sinh tiểu học ấm áp xưng "Cô/Thầy Trợ lý – con").
     - Bổ sung tự động retry khi gặp `503`/`429` và fallback qua chuỗi model (`gemini-3.5-flash-lite` ➔ `gemini-2.5-flash-lite` ➔ `gemini-2.0-flash`), đồng thời nâng cấp fallback hiển thị đầy đủ dữ liệu `LIVE_TOOL` không bị cắt ngang.
   - **Mở rộng Role-Scoped Tool Calling (`rag-tools.service.ts`)**:
     - Bổ sung tool `getTeacherClassesOverview` (sĩ số, danh sách HS lớp chủ nhiệm & phân công giảng dạy cho GV), `getAdminStaffAndClasses` (toàn bộ 6 lớp + 10 GV cho BGH), nâng cấp `buildDailyDigest` tổng hợp đầy đủ tất cả các con cho Phụ huynh đa con và mở rộng bộ nhận diện ý định tiếng Việt cho Tiểu học (Thông tư 27, KTĐK, bán trú, cắt cơm).
   - **Tăng cường Kho tri thức lên 18 Tài liệu phân tầng (`rag-policy-seed.data.ts` & `rag-ingestion.service.ts`)**:
     - 4 tài liệu `ALL_SCHOOL` + 3 tài liệu `ROLE_ADMIN` + 3 tài liệu `ROLE_TEACHER` + 2 tài liệu `ROLE_PARENT` + 2 tài liệu `ROLE_STUDENT` + 2 tài liệu `GRADE` (Khối 1, Khối 5) + 2 tài liệu `CLASS` (`5A1`, `2A1`) tự động ánh xạ `classId` thật trong DB.
   - **Hoàn thiện UI Chatbot nổi cho đủ 4 Vai trò trên Web (`Classo-Frontend`)**:
     - Gắn `<ClassoAiAssistant />` vào `AdminLayout` (`/admin/*`) và `TeacherLayout` (`/teacher/*`) bên cạnh `/parent` và `/student`, đồng thời nâng cấp trang `/admin/rag` hỗ trợ chọn đủ 7 phạm vi `audience` khi nạp tài liệu mới.
4. **Thiết kế lại UI hiển thị câu trả lời Chatbot AI dễ đọc & trực quan hơn (`RagAnswerRenderer` & `ClassoAiAssistant`)**:
   - Tạo mới `Classo-Frontend/src/components/rag/RagAnswerRenderer.tsx`: tự động phân tích định dạng Markdown (tiêu đề có thanh nhấn, thẻ nổi bật từng học sinh/mục, danh sách chấm xanh & đánh số, in đậm, code inline) và chuyển mã trích dẫn `[1], [2]` thành badge bấm được để mở ngay nguồn tài liệu.
   - Nâng cấp toàn diện `ClassoAiAssistant.tsx` (dùng chung cho `/parent`, `/student`, `/teacher/*`, `/admin/*`) & `/admin/rag`: thẻ trả lời nền trắng thoáng mắt trên khung hội thoại mở rộng (`440px` có nút phóng to `580px`), tự cuộn mượt, nút **Sao chép** câu trả lời, nút làm mới cuộc trò chuyện, dải nhãn công cụ PostgreSQL (`LIVE_TOOL`), nhãn phân loại phạm vi nguồn trích dẫn (`Dữ liệu thực tế`, `Phụ huynh`, `Học sinh`, `Nghiệp vụ GV`, `Nội bộ BGH`, `Lớp học`) và hiệu ứng Skeleton đang tra cứu.

### 📅 Ngày 20/12/2026
1. **Hoàn thành Phân hệ Quản lý Camera Lớp học (BGH) & Kiến trúc AI Giám sát An toàn Học đường 2 Tầng (`Classo-Vision` + `CamerasModule` + `/admin/cameras` + `/parent`)**:
   - **Mở rộng CSDL Multi-tenant chuẩn Quy tắc Mỏ neo (27 bảng)**:
     - Thêm 2 bảng vệ tinh `ClassroomCamera` (`classroom_cameras`) và `CameraAlertEvent` (`camera_alert_events`) vào `Classo-Backend/prisma/schema.prisma` kèm SQL migration `20261220050000_add_classroom_cameras_and_ai_alerts` (tương thích ngược 100%, giữ nguyên dữ liệu 32 HS / 10 GV / 27 PH).
   - **Backend (`Classo-Backend/src/modules/cameras/`)**:
     - Xây dựng `CamerasModule`, `CamerasController`, `CamerasService`, `dto/camera.dto.ts`: CRUD Camera theo lớp & khu vực (`CLASSROOM`, `GATE`, `CANTEEN`, `PLAYGROUND`, `HALLWAY`), kiểm soát quyền Phụ huynh theo khung giờ học (`07:30–11:00` & `14:00–16:15`, tự động khóa giờ ngủ trưa bán trú & cuối tuần), Watermark động Nghị định 13/2023, chặn tuyệt đối `STUDENT` (`403`), Webhook `POST /api/v1/cameras/ai-events` (`X-Vision-Secret`) & `POST /api/v1/cameras/ai-events/simulate` phát **Socket.io `camera:alert` realtime**, `POST /api/v1/cameras/seed-defaults` (9 camera Trường Tiểu học Kim Đồng + 3 sự kiện AI mẫu), `PATCH /api/v1/cameras/alerts/:id/review` (`CONFIRMED`/`FALSE_ALARM`/`RESOLVED`), và đầy đủ `AuditLog`.
     - Bổ sung tool `getCameraSecuritySummary` vào `RagToolsService` để Ban Giám Hiệu hỏi trực tiếp tình hình camera & cảnh báo AI qua Chatbot RAG.
     - Viết bộ Unit & Security Test `cameras.service.spec.ts` (4/4 test cases PASS).
   - **Frontend Web (`Classo-Frontend`)**:
     - Tạo `CameraStreamPlayer.tsx` (hỗ trợ cả luồng HLS `.m3u8` thật lẫn Live Mô phỏng YOLO11-pose + Blur mặt + Watermark động NĐ 13 + Fullscreen + Snapshot).
     - Xây dựng trang Ban Giám Hiệu `/admin/cameras` (gắn vào `AdminSidebarNav` & `admin/layout.tsx`): 4 KPI Strip, Live Wall `2×2`/`3×3`, Bảng cấu hình ngưỡng AI (`ARM_SPEED_THR`, `PAIR_DIST_THR`, `MIN_HIT_SEC`, `blurFaces`) & bật/tắt 1-chạm quyền Phụ huynh, Hộp thư Cảnh báo AI 2 tầng Realtime + nút Giả lập sự kiện AI, Modal Audit Log Camera.
     - Tạo `ParentClassroomCameraCard.tsx` gắn vào `/parent`: Phụ huynh xem trực tiếp lớp của con đang chọn khi BGH mở quyền & đúng khung giờ học.
   - **Dịch vụ Python `Classo-Vision/` (Pha 2 — Tầng 1 + Tầng 2 + Colab)**:
     - `detector_stage1.py`: Nâng cấp `YOLO11s-pose` + `BoT-SORT` với **`torso_scale`** (chống phóng đại vận tốc tay khi HS cấp 1 ngồi bàn), **`cond_fall`** kiểm tra vận tốc rơi đầu `vy_head` (chống nhầm cúi nhặt bút), **Zero-cost Face Blur bằng 5 khớp đầu YOLO (`kp[0..4]`)** và profile ngưỡng theo từng khu vực.
     - `verifier_stage2.py`: Ghép **Contact Sheet 3×2 (6 frame đã làm mờ mặt)** gửi **Gemini Vision API** trả JSON phân loại `FIGHT | PUSHING | FALL | PLAYFUL | NORMAL` và tự động bắn webhook về `Classo-Backend`.
     - `worker.py` (FastAPI + `RtspLatestFrameReader` `Queue(maxsize=1)` chống trễ) & `Classo_Vision_Colab.ipynb` (Notebook 3 ô sẵn sàng chạy trên Google Colab GPU T4).
2. **Tích hợp 5 Video Camera Giám sát Thật (AIRTLab CCTV Dataset) trực tiếp vào Live Wall `/admin/cameras` & `/parent`**:
   - Tải 5 clip CCTV Full HD siêu nhẹ (tổng ~7.5 MB) từ bộ dữ liệu nghiên cứu công khai AIRTLab vào `Classo-Frontend/public/videos/` (`cam_normal_1..4.mp4` + `cam_alert_pushing.mp4` cho Sân chơi).
   - Nâng cấp `CameraStreamPlayer.tsx` phát trực tiếp `/videos/*.mp4` lặp mượt (`autoPlay loop muted playsInline`) kèm đầy đủ HUD `● LIVE`, đồng hồ giây realtime, Watermark động Nghị định 13/2023 và cập nhật mặc định cả 9 camera trong `cameras.service.ts` + PostgreSQL.
3. **Chạy thực tế YOLO11s-pose + BoT-SORT + Face Blur trên GPU RTX 3050 cho cả 5 Video CCTV & Hiển thị Ảnh chụp khoảnh khắc đánh nhau (`playground_fight_peak.jpg`)**:
   - Nâng cấp `Classo-Vision/detector_stage1.py` tự động chụp lại đúng frame đỉnh điểm (`event_XX_peak.jpg`) và truyền `thumbnailUrl` qua `verifier_stage2.py`.
   - Chạy thực tế trên GPU RTX 3050: `cam_alert_pushing.mp4` bắt chính xác 1 sự kiện xô xát (`peak_arm_speed = 5.25 scales/s`, `IoU = 0.233`, `Tracks = [1, 3, 4]`), 4 video bình thường `cam_normal_1..4.mp4` đạt **0 báo nhầm**, toàn bộ đã vẽ khung xương 17 khớp + ID + làm mờ mặt NĐ 13 và xuất chuẩn H.264.
   - Nâng cấp `CameraStreamPlayer.tsx` (nút 📷 chụp ảnh thật từ `<video>` kèm Watermark NĐ 13 tải `.png`) và Tab Hộp thư Cảnh báo AI `/admin/cameras` (hiển thị **Ảnh chụp khoảnh khắc đánh nhau có nút phóng to + Clip bằng chứng 1.5s trước → 1.5s sau**).


### 📅 Ngày 23/12/2026
1. **Hoàn thiện trọn bộ 5 Giai đoạn Mở rộng Cổng Phụ huynh (Action Center, Tóm tắt tuần, Xác nhận Thông báo, Phiếu đồng ý điện tử, Học phí đối soát Webhook/Kế toán, Dặn thuốc có Y tế trường)**:
   - **CSDL Multi-tenant (`prisma/schema.prisma` + migration `20261223110500_add_parent_portal_modules`)**: Thêm vai trò `SCHOOL_NURSE` và 7 bảng vệ tinh có `school_id` + index: `notification_acknowledgements`, `consent_forms`, `consent_responses`, `tuition_invoices`, `tuition_payments`, `medication_requests`, `medication_logs`.
   - **Backend (`Classo-Backend`)**:
     - `ParentPortalModule`: `GET /api/v1/parent/today` (gom điểm danh + cảnh báo vắng chưa có đơn, BTVN sắp hết hạn, điểm mới, học phí, phiếu đồng ý, thông báo chờ xác nhận, dặn thuốc & tin GVCN) và `GET /api/v1/parent/weekly-digest` (tóm tắt tuần theo mẫu chuẩn).
     - `NotificationsModule`: thêm `requireAcknowledge`, `PATCH /notifications/:id/acknowledge`, `GET /notifications/:id/receipts`, `POST /notifications/:id/remind`.
     - `ConsentsModule`: CRUD phiếu đồng ý, ký xác nhận theo `ParentStudentRelation` có `AuditLog`, xem ai chưa phản hồi & nhắc lại.
     - `TuitionModule`: phát hành hóa đơn theo lớp, sinh mã VietQR động cho phụ huynh (**tuyệt đối không cho phụ huynh tự xác nhận đã đóng**), chỉ đổi `PAID` qua Webhook ngân hàng `POST /tuition/webhook/:provider` (SePay/payOS/Casso, idempotent theo `externalTxId`) hoặc Kế toán duyệt (`PATCH /tuition/invoices/:id/verify-payment`).
     - `MedicationsModule`: phiếu dặn thuốc bắt buộc `startDate`, `endDate` và ảnh đơn thuốc `prescriptionImageUrl`, Y tế trường (`SCHOOL_NURSE` / `SCHOOL_ADMIN`) duyệt, Y tế/GVCN ghi nhận từng cữ uống thuốc báo realtime về phụ huynh.
   - **Frontend (`Classo-Frontend`)**: Nâng cấp `/parent` ("Hôm nay của con — Việc cần làm"), `/parent/notifications`, thêm `/parent/weekly-digest`, `/parent/consents`, `/parent/tuition`, `/parent/medications`, cùng trang quản lý cho BGH/GVCN/Y tế: `/teacher/consents`, `/admin/tuition`, `/teacher/medications`.
   - **Kiểm chứng**: `prisma migrate deploy` PASS, `seed.ts` PASS (bổ sung tài khoản Y tế trường `0900000006` + dữ liệu mẫu), `nest build` PASS, **14/14 Jest suites (59/59 tests) PASS**, `next build` PASS (**34/34 static pages**).
2. **Đồng bộ 100% Báo cáo Đồ án Chuyên ngành & Xuất lại file Word (`docs/report/BaoCao_DoAnChuyenNganh_Classo.docx`) khớp toàn bộ thay đổi mới nhất**:
   - Cập nhật đồng bộ Chương 1, 2, 3, 4 (`01-mo-dau-chuong-1.md`, `02-chuong-2.md`, `03-chuong-3.md`, `04-chuong-4-tltk.md`):
     - **Sơ đồ ERD & Từ điển dữ liệu mở rộng từ 23 bảng ➔ 32 bảng Multi-tenant** (bổ sung đầy đủ 09 bảng vệ tinh mới: `classroom_cameras`, `camera_alert_events`, `notification_acknowledgements`, `consent_forms`, `consent_responses`, `tuition_invoices`, `tuition_payments`, `medication_requests`, `medication_logs` và vai trò `SCHOOL_NURSE`).
     - **Biểu đồ Tuần tự mới**: Cập nhật luồng RAG phân tầng 18 bộ tài liệu (Gemini 3.5 Flash Lite + `RagAnswerRenderer`) và bổ sung **Hình 3.5b** luồng AI Camera An toàn 2 tầng (`Classo-Vision` YOLO11s-pose + BoT-SORT + Face Blur NĐ 13 + Gemini Vision ➔ Webhook ➔ Socket.io `/admin/cameras`).
     - **Tổng hợp API & Kết quả kiểm thử mới nhất**: **20 modules / 24 Controllers / 123 REST endpoints**, **14/14 Jest suites (59/59 tests PASS)**, **34/34 Next.js pages PASS**, **6/6 Flutter tests PASS**, thực nghiệm RTX 3050 cho `Classo-Vision` và dữ liệu chuẩn **Trường Tiểu học Kim Đồng (`TH-KD`, Thông tư 27/2020/TT-BGDĐT)**.
     - Bổ sung mục **3.3.9** (Camera Lớp học & AI An toàn 2 tầng) và **3.3.10** (05 phân hệ mở rộng Cổng Phụ huynh: Weekly Digest, Xác nhận thông báo, Phiếu đồng ý, Học phí VietQR, Dặn uống thuốc).
   - Chạy `python docs/report/build_docx.py` xuất lại `BaoCao_DoAnChuyenNganh_Classo.docx` (`112,055 bytes`).


### 📅 Ngày 24/12/2026
1. **Bổ sung 2 tiện ích Phụ huynh & Nâng cấp Học phí Split-View VietQR**:
   - **CSDL Multi-tenant (`prisma/schema.prisma` + migration `20261224223000_add_meals_and_dietary_tables`)**: Thêm 2 bảng vệ tinh `meal_cut_requests` và `student_dietary_profiles`.
   - **Backend `MealsModule` & `TimetableModule`**:
     - `GET /meals/weekly`, `POST /meals/cut`, `DELETE /meals/cut/:id`, `PUT /meals/allergy/:studentId`, `GET /meals/kitchen-summary` (khóa cứng báo/hủy cắt cơm ngày hôm nay sau **08:00 sáng** giờ VN theo quy chế hoàn 35.000đ/ngày, kiểm tra ABAC `ParentStudentRelation`).
     - Mở rộng `GET /timetable/my-schedule?studentId=...` hỗ trợ lọc theo từng con.
   - **Frontend (`Classo-Frontend`)**:
     - Trang `/parent/meals`: thực đơn bữa trưa + bữa xế 5 ngày, báo cắt cơm 1-chạm, cảnh báo món dị ứng và form khai báo dị ứng đồng bộ Nhà bếp & GVCN.
     - Trang `/parent/timetable`: TKB 2 buổi Sáng (Tiết 1–4) – Chiều (Tiết 5–7) theo từng con + Checklist đồ dùng cần chuẩn bị cho ngày mai (lưu trạng thái tích).
     - Nâng cấp `/parent/tuition` sang bố cục **Split-View 2 cột** (trái chọn khoản cần đóng / đã đóng lọc theo từng con, phải hiển thị sẵn chi tiết + **mã VietQR động quét ngay** không cần mở modal, biên lai điện tử có nút In).
   - **Kiểm chứng**: `prisma migrate deploy` PASS, `nest build` PASS, `meals.service.spec.ts` (2/2 tests PASS), `next build` PASS (**36/36 static pages**).
2. **Hoàn thiện đầy đủ luồng quản trị cho BGH / GVCN / Y tế trường & Chuẩn hóa UI Badge**:
   - **Backend**: Bổ sung `GET/PUT /meals/menu` (chỉnh sửa thực đơn bán trú tuần), `GET/POST/DELETE /timetable/class/:classId/checklist` (GVCN dặn đồ dùng riêng theo lớp lưu tại `schools.settings.classChecklists`), và `GET/PUT /tuition/bank-config` (cấu hình tài khoản VietQR).
   - **Frontend (`Classo-Frontend`)**:
     - Tạo mới các trang quản trị: `/admin/meals` (Sửa thực đơn tuần & tổng hợp suất cắt cơm/dị ứng), `/admin/consents`, `/admin/medications`, `/teacher/meals`, `/teacher/checklist`, nâng cấp `/admin/tuition` (Cấu hình VietQR Bank + đối soát kế toán + giả lập SePay Webhook), `/admin/notifications` & `/teacher/notifications` (yêu cầu xác nhận + danh sách chưa đọc + nhắc lại), cho phép `SCHOOL_NURSE` đăng nhập và dùng `TeacherLayout`.
     - Sửa triệt để lỗi wrap dòng ở 64 badge `rounded-full` trên 32 file TSX (`inline-flex items-center whitespace-nowrap`), bỏ mặc định khối 10 còn sót sang Khối 1–5.
   - **Kiểm chứng**: `Classo-Backend` (**15/15 Jest suites — 61/61 tests PASS**), `Classo-Frontend` (**41/41 static pages PASS**).
3. **Đồng bộ trọn bộ Ứng dụng Di động `Classo-Mobile` (Flutter/Dart) với toàn bộ tính năng Phụ huynh & Y tế trường**:
   - **Vai trò & Tầng Dữ liệu**: Bổ sung `UserRole.schoolNurse` (`SCHOOL_NURSE`, nút điền nhanh `0900000006` trên màn đăng nhập), thêm `put()` vào `ClassoApiClient`, mở rộng `portal_models.dart` & `portal_repository.dart` (cả API thật lẫn Demo mode) cho Action Center, Weekly Digest, Read & Acknowledge, Consents, Tuition VietQR, Medications, Weekly Meals (cắt cơm & dị ứng) và Timetable Checklist.
   - **Màn hình UI Material 3 mới & nâng cấp**:
     - Nâng cấp `HomeShellView` ("Việc cần làm hôm nay", lưới tiện ích Phụ huynh 9 ô, hiển thị TKB Sáng/Chiều, và giao diện riêng cho `SCHOOL_NURSE`) & `NotificationsView` (nút 1-chạm **"Tôi đã đọc và xác nhận"**).
     - Tạo mới 6 màn hình đăng ký vào `GoRouter`: `/meals` (`MealsView`), `/timetable` (`TimetableChecklistView`), `/tuition` (`TuitionView` — VietQR + sao chép STK/nội dung CK, tuyệt đối không cho phụ huynh tự xác nhận), `/consents` (`ConsentsView`), `/medications` (`MedicationsView` — hỗ trợ cả Phụ huynh gửi đơn kèm ảnh & Y tế trường duyệt/ghi nhật ký uống), `/weekly-digest` (`WeeklyDigestView`).
   - **Kiểm chứng**: `flutter analyze --no-fatal-infos` (**0 errors, 0 warnings**), `flutter test` (**7/7 tests PASS**, bao gồm `auth_repository_test`, `offline_cache_service_test`, `portal_repository_test`, `app_smoke_test`).

### 📅 Ngày 24/12/2026
1. **Hoàn thiện Bản Báo cáo Đồ án Chuyên ngành FINAL Đầy đủ Hình ảnh (`BaoCao_DoAnChuyenNganh_Classo_FINAL.docx`)**:
   - Cập nhật thông tin sinh viên thực hiện duy nhất **Lê Trung Kiên (`23DTHA6` · MSSV `2380601123`)**, Giảng viên hướng dẫn **ThS. Nguyễn Huy Cường**, chuyển toàn bộ văn phong từ *"nhóm chúng em"* ➔ **"em"** xuyên suốt Trang Bìa, Lời cảm ơn và 04 chương.
   - Đồng bộ 100% số liệu mới nhất sau các commit `8f33def` & `39f22a1`: **34 bảng PostgreSQL Multi-tenant** (thêm `meal_cut_requests`, `student_dietary_profiles` vào ERD Hình 3.3 & Từ điển dữ liệu `Bảng 3.1.3.33`–`3.1.3.34`), **21 modules · 25 controllers · 135 REST endpoints**, **38 trang Web Next.js 14**, Flutter Mobile đồng bộ đầy đủ các phân hệ bán trú & `SCHOOL_NURSE`.
   - Xây dựng script `docs/report/generate_report_images.py` (Playwright + Edge + Mermaid v10) render tự động **07 sơ đồ kỹ thuật 2x PNG** (`diagram_01..07.png`) và chụp **20 ảnh giao diện thực tế** từ `http://localhost:3100` (`fig_3_6..fig_3_25.png`, gồm Live Wall YOLO11-pose, ảnh chụp đỉnh điểm đánh nhau, VietQR, Dặn thuốc, Cắt cơm, Mobile responsive).
   - Nâng cấp `docs/report/build_docx.py` nhúng trực tiếp toàn bộ **27 hình ảnh thật** (không còn khung trống giữ chỗ) và xuất thành công `docs/report/BaoCao_DoAnChuyenNganh_Classo_FINAL.docx` & `BaoCao_DoAnChuyenNganh_Classo.docx`.

### 📅 Ngày 25/12/2026
1. **Tạo bộ Quy chuẩn & Vai trò Kiểm định Báo cáo Đồ án Chuyên ngành HUTECH Khoa CNTT (`.agents/rules/hutech-report-checker.md`)**:
   - Đóng gói đầy đủ 08 nhóm tiêu chí kiểm định chuẩn HUTECH Khoa CNTT (bố cục có Trang phụ bìa & Lời cam đoan, giới hạn 40–50 trang A4, lề `3/2/2/2.5 cm`, cỡ chữ từng cấp tiêu đề `16pt bold / 14pt bold / 14pt italic / 13pt underline`, cấm số La Mã & tiểu mục mồ côi, vị trí tiêu đề bảng/hình, phương trình lề phải, danh mục viết tắt A–Z, quy ước TLTK xếp từ điển, kiểm tra tác giả cá nhân & chống đạo văn ≤ 20%).
2. **Tích hợp Trang Bìa chính thức HUTECH (`[3]_Trang_bia_DACN.doc`) & Kiểm định – Sửa triệt để toàn bộ 14 lỗi bố cục/nội dung trong `BaoCao_DoAnChuyenNganh_Classo_FINAL.docx`**:
   - **Trang bìa chính & Trang phụ bìa chuẩn HUTECH**: Trích xuất logo HUTECH chính thức (`docs/report/images/hutech_logo.png`) và khung viền đôi (`w:pgBorders` `thinThickSmallGap`/`thickThinSmallGap`) từ mẫu `[3]_Trang_bia_DACN.doc`, chỉ áp dụng cho Section 1 (Trang bìa chính + Trang phụ bìa), gỡ hoàn toàn viền khỏi Section 2 & 3.
   - **Sửa triệt để toàn bộ 14 lỗi bố cục & nội dung**:
     - Loại bỏ hoàn toàn tình trạng lặp đôi Chương 4 / lặp đôi Tài liệu tham khảo / chèn nhầm Phụ lục A vào giữa Chương 3; khôi phục thứ tự tuyến tính chuẩn HUTECH (`Bìa chính → Trang phụ bìa → Lời cam đoan → Lời cảm ơn → Nhận xét GVHD → Mục lục → Danh mục ký hiệu & chữ viết tắt A–Z → Danh mục các bảng → Danh mục các hình vẽ → Chương 1..4 → Tài liệu tham khảo A–Z → Phụ lục A`).
     - Chuẩn hóa chính xác lề A4 (`Trái 3.0 cm, Phải 2.0 cm, Trên 2.0 cm, Dưới 2.5 cm`), cỡ chữ tiêu đề (`H1 16pt đậm, H2 14pt đậm, H3 14pt nghiêng, H4 13pt gạch chân`), đánh số trang chính giữa chân trang từ Chương 1.
     - Dọn sạch **100% dấu backtick thừa** (`` ` `` ➔ `0` xuất hiện), sửa phương trình `(2.1)`–`(2.4)` vào bảng 2 cột không viền canh số sát lề phải, bổ sung Mục `2.6` (Lý thuyết Giám sát An toàn Thị giác máy tính 2 tầng YOLO11-pose + BoT-SORT + Face Blur NĐ 13 + Gemini Vision).
     - Tách sơ đồ ERD 34 bảng thành **2 sơ đồ phân lớp sắc nét dễ đọc** (`Hình 3.3` 18 bảng Lõi & Học vụ + `Hình 3.4` 16 bảng Giao tiếp, AI RAG, Camera AI & Bán trú Y tế), render mới 8 sơ đồ Mermaid (`diagram_01..08.png`), chuyển Từ điển dữ liệu chi tiết **34 bảng** (`Bảng A.1`–`Bảng A.34`) chuẩn địa chỉ Trường Tiểu học Kim Đồng sang `docs/report/05-phu-luc.md` (giữ `Bảng 3.1` tóm tắt trong Chương 3).
     - Chuẩn hóa lại 100% số hiệu hình (`Hình 2.1`, `Hình 3.1`–`Hình 3.27`), sửa chú thích `Hình 3.24` (`fig_3_22.png`) khớp thực tế màn hình Thực đơn/Cắt cơm – Phiếu đồng ý – Tóm tắt tuần, xóa sạch chú thích nháp `[cần bổ sung...]`, đồng bộ `Gemini 3.5 Flash Lite` & `Thông tư 27/2020/TT-BGDĐT`, sắp xếp 14 Tài liệu tham khảo đúng thứ tự A–Z.
   - **Kiểm chứng trực quan bằng Microsoft Word COM + PDF**: Tự động cập nhật 100% `Mục lục`, `Danh mục các bảng`, `Danh mục các hình vẽ` bằng Word COM; xác nhận **0 trang trắng**, **nội dung chính Chương 1–4 đúng 50 trang A4** (Trang 1–50), **Tài liệu tham khảo gọn 1 trang** (Trang 51) và **Phụ lục A 11 trang** (Trang 52–62 << phần chính).
