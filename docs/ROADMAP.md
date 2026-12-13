# CLASSO - LỘ TRÌNH PHÁT TRIỂN DỰ ÁN CHI TIẾT (MASTER ROADMAP)

> **Mô hình triển khai:** Agile / Scrum chia theo từng Sprint (1-2 tuần/sprint).  
> **Nguyên tắc xuyên suốt:** Web trước, Mobile sau; Multi-tenant từ lõi; Bảo vệ dữ liệu trẻ em theo Nghị định 13/2023/NĐ-CP; Tối ưu trải nghiệm cho 4 nhóm người dùng.

---

## TỔNG QUAN CÁC GIAI ĐOẠN

```mermaid
flowchart LR
    G0["Giai đoạn 0<br/>Kiến trúc & CSDL<br/>(ĐÃ XONG)"] --> G1["Giai đoạn 1<br/>Nền tảng & Quản trị<br/>(Sprint 1 - 4)"]
    G1 --> G2["Giai đoạn 2<br/>Nghiệp vụ Học tập<br/>(Sprint 5 - 8)"]
    G2 --> G3["Giai đoạn 3<br/>Giao tiếp Realtime<br/>(Sprint 9 - 11)"]
    G3 --> G4["Giai đoạn 4<br/>Mobile App Expo<br/>(Sprint 12 - 14)"]
    G4 --> G5["Giai đoạn 5<br/>Kiểm thử & Golive<br/>(Sprint 15 - 16)"]
```

---

## CHI TIẾT TỪNG GIAI ĐOẠN

### GIAI ĐOẠN 0: KHỞI TẠO KIẾN TRÚC & THIẾT KẾ KỸ THUẬT (ĐÃ HOÀN THÀNH ✅)
- [x] Thiết lập cấu trúc Monorepo (`Classo-Backend`, `Classo-Frontend`, `Classo-Mobile`, `Classo-Infra`).
- [x] Thiết kế CSDL PostgreSQL 19 bảng Multi-tenant (`prisma/schema.prisma`).
- [x] Cấu hình Docker Compose: PostgreSQL 16 + Redis 7 + Adminer.
- [x] Bộ quy chuẩn Antigravity (`.agents/rules/` & `.agents/skills/`).
- [x] Tài liệu PRD, Kiến trúc, Bảo mật & phân quyền trong `docs/`.

---

### GIAI ĐOẠN 1: HỆ THỐNG NỀN TẢNG & QUẢN TRỊ TRƯỜNG HỌC (SPHRINT 1 - 4)
*Mục tiêu: Đăng nhập đa vai trò, quản lý trường, niên khóa, khối/lớp, hồ sơ học sinh, giáo viên và Import Excel.*

#### Sprint 1: Khởi động CSDL & Xác thực Đa trường (Auth & Multi-Tenant Core)
- **Backend**:
  - Chạy Docker DB và Prisma migration tạo 19 bảng trên PostgreSQL.
  - Xây dựng `TenantContextInterceptor` dùng `AsyncLocalStorage` để tự động gán `schoolId` vào request.
  - Auth Module: Đăng nhập qua SĐT/Email + Mật khẩu (Argon2), cấp phát JWT mang `{userId, schoolId, roles}`.
  - Cơ chế Refresh Token lưu Redis, đổi mật khẩu, phân quyền `@Roles()` Guard.
- **Frontend**:
  - Dựng Auth Pages: Màn hình Đăng nhập hiện đại, chọn trường (nếu user thuộc nhiều trường), Quên mật khẩu.
  - Setup Client State (Zustand + React Query) lưu phiên đăng nhập và Token.
- **DoD**: Đăng nhập thành công, token được lưu an toàn, truy cập đúng vai trò.

#### Sprint 2: Quản lý Trường học, Niên khóa, Khối & Lớp (BGH Dashboard)
- **Backend**:
  - CRUD School Profile, Academic Years (Niên khóa), Semesters (Học kỳ).
  - CRUD Grades (Khối 1-12), Classes (Lớp học, phòng học, gán GVCN).
  - CRUD Subjects (Danh mục môn học theo khối).
- **Frontend**:
  - Shell Layout chuẩn cho BGH/Admin: Sidebar navigation, Topbar, breadcrumbs, Dark/Light theme.
  - Màn hình Quản lý Năm học & Lớp học: Bảng danh sách lớp, bộ lọc khối, modal thêm/sửa lớp học.
- **DoD**: Admin trường tạo được năm học 2026-2027, tạo danh sách các lớp từ 10A1 -> 10A10.

#### Sprint 3: Hồ sơ Học sinh, Giáo viên & Phân công Giảng dạy
- **Backend**:
  - Quản lý hồ sơ học sinh: Mã học sinh, ngày sinh, giới tính, thông tin liên hệ phụ huynh.
  - Phân công giảng dạy (`TeacherAssignment`): Gán GV bộ môn cho từng môn học tại từng lớp.
  - Liên kết Phụ huynh - Học sinh (`ParentStudentRelation`).
- **Frontend**:
  - Giao diện Quản lý Giáo viên & Ma trận phân công giảng dạy trực quan.
  - Giao diện Hồ sơ Học sinh: Danh sách học sinh theo lớp, xem chi tiết lý lịch học sinh.
- **DoD**: BGH phân công được GV A dạy Toán lớp 10A1, GV B dạy Văn lớp 10A1; liên kết phụ huynh vào học sinh.

#### Sprint 4: Import / Export Excel Hàng Loạt Chuẩn Bộ GD&ĐT
- **Backend**:
  - Tích hợp `exceljs` parse file Excel danh sách học sinh, kiểm tra trùng lặp mã HS, validate dữ liệu (Zod).
  - Đẩy tác vụ Import lớn (>500 học sinh) vào Redis BullMQ để xử lý ngầm không block request.
  - Export danh sách học sinh, phân công lớp ra template Excel chuẩn.
- **Frontend**:
  - Màn hình Import: Tải file mẫu `.xlsx`, kéo thả file, xem trước dữ liệu (Preview & Error Highlight trước khi lưu).
- **DoD**: BGH tải file Excel 1.000 học sinh lên, hệ thống parse và tạo dữ liệu trong < 10 giây, báo cáo dòng lỗi cụ thể.

---

### GIAI ĐOẠN 2: NGHIỆP VỤ HỌC TẬP & ĐÁNH GIÁ (SPRINT 5 - 8)
*Mục tiêu: Điểm danh thông minh, nộp & duyệt đơn xin nghỉ, sổ điểm điện tử tốc độ cao.*

#### Sprint 5: Điểm danh Thông minh & Báo vắng Tức thì
- **Backend**:
  - API Điểm danh theo lớp và ngày: Trạng thái `Có mặt`, `Vắng phép`, `Vắng không phép`, `Đi muộn`.
  - Tích hợp Event / Redis Queue: Tự động bắn thông báo tức thì đến tài khoản phụ huynh khi con vắng/muộn.
  - Thống kê chuyên cần theo tuần/tháng/kỳ cho BGH và GVCN.
- **Frontend**:
  - Màn hình Điểm danh GVCN: Tối ưu 1-chạm (Giao diện thẻ học sinh kèm avatar, nút bấm màu trực quan: Xanh/Vàng/Đỏ/Tím).
  - Màn hình Phụ huynh: Widget chuyên cần hôm nay của con ngay đầu trang chủ.
- **DoD**: GVCN điểm danh 40 học sinh chỉ trong 30 giây, phụ huynh học sinh vắng nhận thông báo ngay lập tức.

#### Sprint 6: Quy trình Đơn xin Nghỉ học Trực tuyến
- **Backend**:
  - API nộp đơn xin nghỉ: Phụ huynh chọn ngày nghỉ, nhập lý do, đính kèm ảnh đơn/giấy khám bệnh.
  - API phê duyệt: GVCN duyệt / từ chối kèm lý do phản hồi.
  - Tự động đồng bộ: Khi đơn được duyệt, hệ thống tự động ghi nhận `Vắng phép` vào bảng điểm danh ngày tương ứng.
- **Frontend**:
  - Form nộp đơn xin nghỉ của Phụ huynh: Đơn giản, dễ dùng trên điện thoại.
  - Hộp thư duyệt đơn của GVCN: Badge đếm số đơn chờ duyệt, nút 1-click "Duyệt đơn".
- **DoD**: Phụ huynh nộp đơn lúc 7h sáng, GVCN mở web bấm duyệt -> bảng điểm danh tự động cập nhật.

#### Sprint 7: Sổ điểm Điện tử & Nhập điểm Zero-Lag (Excel-Like)
- **Backend**:
  - Bảng điểm chi tiết: Miệng, 15 phút, 45 phút, Giữa kỳ, Cuối kỳ theo Thông tư Bộ GD&ĐT.
  - Kiểm soát phân quyền: GV Bộ môn chỉ được nhập môn của mình ở lớp được phân công.
  - Tự động tính điểm trung bình môn, GPA học kỳ.
- **Frontend**:
  - Bảng nhập điểm tối ưu bàn phím: Dùng phím mũi tên `↑ ↓ ← →` để di chuyển giữa các ô điểm, phím `Enter` tự động lưu bản nháp, validate điểm số từ 0 đến 10.
- **DoD**: Giáo viên nhập điểm liên tục cho cả lớp 45 học sinh bằng bàn phím mượt mà không có độ trễ.

#### Sprint 8: Khóa Sổ điểm & Nhật Ký Kiểm Toán (Audit Trail)
- **Backend**:
  - Cơ chế BGH mở/khóa cổng nhập điểm theo đợt.
  - Bắt buộc điền lý do khi sửa điểm đã lưu; ghi vết toàn bộ vào `audit_logs` (ai sửa, giá trị cũ, giá trị mới, IP, thời gian).
  - Báo cáo thống kê học lực toàn trường (Tỷ lệ Giỏi, Khá, Trung bình, Yếu).
- **Frontend**:
  - Màn hình xem học bạ/bảng điểm chi tiết của Phụ huynh và Học sinh (chỉ xem điểm của con mình).
  - Màn hình BGH xem lịch sử sửa điểm toàn trường.
- **DoD**: Mọi hành vi can thiệp vào điểm số đều được lưu vết minh bạch.

---

### GIAI ĐOẠN 3: GIAO TIẾP & NỘI DUNG REALTIME (SPRINT 9 - 11)
*Mục tiêu: Kênh thông báo tập trung, bảng tin trường, sổ liên lạc, chat trực tuyến.*

#### Sprint 9: Hệ thống Thông báo Đẩy & Hộp thư Nhà trường
- **Backend**:
  - Module Notifications: Hỗ trợ gửi thông báo theo nhóm: Toàn trường, Khối, Lớp, hoặc Cá nhân.
  - Phân loại: Tin khẩn (Bão/Lũ/Nghỉ học), Tin học tập, Tin sự kiện, Tin học phí.
- **Frontend**:
  - Trung tâm thông báo (Notification Center): Chuông thông báo realtime trên thanh header, badge đếm tin chưa đọc.
- **DoD**: BGH phát thông báo khẩn toàn trường, tất cả tài khoản phụ huynh/học sinh nhận chuông thông báo ngay.

#### Sprint 10: Bảng tin Trường học (School Feed) & Thời khóa biểu
- **Backend**:
  - API đăng bài viết, hình ảnh hoạt động ngoại khóa, thực đơn bán trú tuần.
  - API Thời khóa biểu theo tuần (tiết 1 - tiết 5 sáng/chiều) của từng lớp và từng giáo viên.
- **Frontend**:
  - Bảng tin trực quan kiểu thẻ tin tức (Cards feed).
  - Lưới Thời khóa biểu học sinh và lịch báo giảng của giáo viên.
- **DoD**: Phụ huynh xem được hôm nay con học môn gì, ăn món gì ở trường.

#### Sprint 11: Realtime Chat 1-1 & Chat Nhóm Lớp (WebSocket Gateway)
- **Backend**:
  - NestJS WebSocket Gateway (Socket.io) xác thực bằng JWT.
  - Phân tách room an toàn: `school:{schoolId}:class:{classId}`, `chat:{user1}_{user2}`.
  - Lưu trữ lịch sử tin nhắn trong PostgreSQL, cache tin mới nhất trên Redis.
- **Frontend**:
  - Cửa sổ chat lớp học (GVCN với toàn bộ phụ huynh).
  - Cửa sổ chat riêng tư 1-1 giữa Phụ huynh và GVCN.
- **DoD**: Tin nhắn gửi tức thì dưới 100ms, hiển thị trạng thái đã xem/đang gõ.

---

### GIAI ĐOẠN 4: MOBILE APP VỚI EXPO (SPRINT 12 - 14)
*Mục tiêu: Đưa toàn bộ tính năng của Phụ huynh & Học sinh lên ứng dụng iOS & Android mượt mà.*

#### Sprint 12: Khởi tạo Expo App & Tái sử dụng Core Logic Monorepo
- Dựng ứng dụng Expo SDK 51+ với Expo Router.
- Kết nối chung API client và TypeScript types từ `Classo-Backend`.
- Luồng Đăng nhập, Lưu phiên đăng nhập bảo mật bằng SecureStore.
- Giao diện Bottom Tab Navigation: Trang chủ, Điểm danh, Bảng điểm, Tin nhắn, Cá nhân.

#### Sprint 13: Trải nghiệm Phụ huynh & Học sinh Mobile Native
- Màn hình chuyên cần của con với đồ họa trực quan (Thẻ trạng thái hôm nay, lịch tháng điểm danh).
- Màn hình nộp đơn xin nghỉ học hỗ trợ chụp ảnh trực tiếp từ camera điện thoại.
- Bảng điểm điện tử, biểu đồ tiến độ học tập của con qua các học kỳ.

#### Sprint 14: Push Notification (FCM / Expo Push) & Offline Cache
- Cấu hình Push Notifications qua Firebase Cloud Messaging (FCM).
- Bắn thông báo nổi màn hình khi điện thoại tắt: Có điểm mới, Con đã đến lớp/vắng mặt, Tin nhắn mới từ GV.
- Cache offline cho Thời khóa biểu và Bảng tin (đọc được ngay cả khi mất mạng).
- **DoD**: Build file `.apk` / TestFlight chạy mượt mà trên thiết bị thật.

---

### GIAI ĐOẠN 5: KIỂM THỬ TOÀN DIỆN & TRIỂN KHAI PILOT (SPRINT 15 - 16)
*Mục tiêu: Đảm bảo hiệu năng, bảo mật dữ liệu trẻ em, vận hành thử nghiệm tại trường thật.*

#### Sprint 15: Security Audit & Automated Testing
- Chạy toàn bộ Unit & Integration Test (Jest/Vitest) đạt độ bao phủ > 80% logic nghiệp vụ.
- E2E Test với Playwright cho các luồng quan trọng nhất (Đăng nhập -> Điểm danh -> Nhập điểm -> Báo vắng).
- Kiểm tra bảo mật rò rỉ dữ liệu chéo giữa các trường (`Tenant Isolation Test`).
- Đánh giá tuân thủ Nghị định 13/2023/NĐ-CP (mã hóa dữ liệu, quyền xem thông tin con cái).

#### Sprint 16: Tối ưu Hạ tầng & Chạy Thử Nghiệm (Pilot Release)
- Đóng gói Docker production, tối ưu Nginx Reverse Proxy, cấu hình SSL Let's Encrypt.
- Triển khai thử nghiệm tại 1-2 trường (với dữ liệu thật hoặc giả lập 2.000 học sinh).
- Thu thập phản hồi từ BGH, Giáo viên, Phụ huynh và hoàn thiện.
- Bàn giao tài liệu hướng dẫn sử dụng và video hướng dẫn.
