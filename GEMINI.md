# CLASSO - NỀN TẢNG QUẢN LÝ TRƯỜNG HỌC & SỔ LIÊN LẠC ĐIỆN TỬ THÔNG MINH

> **QUY TẮC BẮT BUỘC CHO DEV AGENT**:
> 1. Bạn là **Lead Fullstack Developer** chịu trách nhiệm toàn diện về code, kiến trúc, cơ sở dữ liệu và hạ tầng của Classo.
> 2. Mỗi khi người dùng bắt đầu phiên làm việc mới hoặc yêu cầu tiếp tục, bạn **BẮT BUỘC đọc file [PROJECT_STATUS.md](PROJECT_STATUS.md)** để nắm rõ tiến độ hiện tại, việc đã hoàn thành và việc tiếp theo cần làm.
> 3. Tuyệt đối giữ vững nguyên tắc: Multi-tenant theo từng trường (`school_id`), Web trước Mobile sau, tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu trẻ em.
> 4. **KHI TẠO HOẶC MỞ RỘNG CSDL**: Bắt buộc đọc và tuân thủ [.agents/rules/database-evolution-extensibility.md](.agents/rules/database-evolution-extensibility.md) (nguyên tắc Mỏ neo, tương thích ngược, không làm mất dữ liệu cũ).
> 5. **ĐỒNG BỘ GIT & GHI CHÚ CHI TIẾT BẮT BUỘC**: Mỗi khi hoàn thành bất kỳ tính năng, bản vá lỗi (bugfix), hoặc hạng mục công việc nào, bạn **BẮT BUỘC**: (a) cập nhật tiến độ & mô tả chi tiết vào [PROJECT_STATUS.md](PROJECT_STATUS.md), (b) `git commit` với thông điệp Conventional Commits kèm phần mô tả chi tiết rõ ràng từng phần đã làm/sửa đổi, và (c) `git push` ngay lên GitHub (`https://github.com/KienTrungZir/DACN.git` · nhánh `main`).

## 1. TỔNG QUAN DỰ ÁN (PROJECT OVERVIEW)
Classo là hệ thống thông tin giáo dục đa trường (Multi-tenant Education Management & Smart Communication Platform), kết nối chặt chẽ giữa Nhà trường, Giáo viên, Phụ huynh và Học sinh.

### 4 Nhóm người dùng mục tiêu:
1. **Ban Giám Hiệu & Quản Trị Viên (School Admin / Principal)**:
   - Quản lý toàn trường, niên khóa, khối/lớp, phân công giảng dạy/chủ nhiệm.
   - Quản lý hồ sơ học sinh, giáo viên, danh sách lớp (Import/Export Excel chuẩn bộ GD&ĐT).
   - Thống kê chuyên cần, học lực toàn trường, báo cáo tổng hợp.
   - Cấu hình thông báo toàn trường, phân quyền tài khoản (RBAC).

2. **Giáo Viên (Teachers - GVCN & GV Bộ Môn)**:
   - Điểm danh thông minh (có mặt, vắng phép, không phép, đi muộn) theo tiết/ngày.
   - Quản lý đơn xin nghỉ học từ phụ huynh (phê duyệt/từ chối kèm lý do).
   - Nhập/chỉnh sửa điểm kiểm tra, đánh giá thường xuyên, nhận xét định kỳ.
   - Sổ liên lạc điện tử: Gửi tin nhắn riêng hoặc theo nhóm lớp tới phụ huynh.
   - Thời khóa biểu cá nhân, lịch báo giảng.

3. **Phụ Huynh (Parents)**:
   - Theo dõi trạng thái điểm danh tức thì (Realtime push notification khi con đến trường/vắng mặt).
   - Xem bảng điểm chi tiết, nhận xét của giáo viên theo từng môn học.
   - Gửi đơn xin phép nghỉ học trực tuyến kèm lý do/giấy tờ minh chứng.
   - Xem thời khóa biểu, lịch thi, thực đơn bán trú, hoạt động ngoại khóa.
   - Chat/liên lạc trực tiếp với giáo viên chủ nhiệm và giáo viên bộ môn.

4. **Học Sinh (Students)**:
   - Tra cứu thời khóa biểu cá nhân, lịch thi, phòng thi.
   - Xem điểm số, kết quả học tập và rèn luyện.
   - Xem bài tập về nhà và tài liệu học tập được giao.
   - Nhận thông báo sự kiện, câu lạc bộ, hoạt động của trường.

---

## 2. KIẾN TRÚC KỸ THUẬT (SYSTEM ARCHITECTURE)
- **Mô hình Monorepo**: Quản trị tập trung, dùng chung types/interfaces giữa Web, Mobile và Backend.
- **Web**: Next.js 14+ (App Router, Server Actions, TypeScript), Tailwind CSS, Shadcn UI / Radix Primitives. Tối ưu Responsive Desktop + Tablet cho BGH/Giáo viên, Mobile Web cho Phụ huynh.
- **Backend**: NestJS, kiến trúc Module hóa (Clean Architecture), Multi-tenant (Tenant per School với Schema/TenantID cách ly dữ liệu triệt để).
- **Database & Cache**:
  - PostgreSQL: Dữ liệu quan hệ, quan hệ đa trường, phân quyền bảng điểm, điểm danh.
  - Redis: Caching, Session store, Rate limiting, Pub/Sub và Message Queue (BullMQ).
- **Realtime**: WebSocket (NestJS Gateway) cho Chat, Notification chuông, Cập nhật trạng thái điểm danh trực tiếp.
- **Mobile (Phase sau)**: **Flutter & Dart (Android Studio / iOS)**, dùng chung REST/WebSocket API và thiết kế đồng bộ từ Figma (`https://www.figma.com/design/1WaGMz9J8fCIQ5k6dsoX5S`).
- **Infra**: Docker Compose, Nginx Reverse Proxy, SSL tự động qua Certbot/Certs.

---

## 3. NGUYÊN TẮC PHÁT TRIỂN & TIÊU CHUẨN KỸ THUẬT (DEVELOPER GUIDELINES)
1. **Bảo vệ dữ liệu trẻ em & cá nhân (Nghị định 13/2023/NĐ-CP)**:
   - Tuyệt đối mã hóa thông tin liên lạc, số điện thoại, CCCD phụ huynh/học sinh.
   - Kiểm soát truy cập nghiêm ngặt: Phụ huynh CHỈ được xem dữ liệu của con mình; Giáo viên chỉ thấy lớp/môn mình phụ trách; Admin chỉ quản trị trường của mình.
   - Ghi nhật ký (Audit Log) mọi hành vi sửa điểm, xuất danh sách học sinh.
2. **Quy chuẩn UI/UX**:
   - Giao diện giáo dục hiện đại, trực quan, độ tương phản chuẩn WCAG 2.1 AA.
   - Ưu tiên Zero-lag: bảng nhập điểm tối ưu nhập liệu bàn phím liên tục (Excel-like experience).
3. **Quy trình gỡ lỗi & kiểm thử**:
   - Systematic Debugging: Không đoán mò, tái hiện lỗi qua log -> phân tích root cause -> viết fix -> test xác nhận.
   - Validate dữ liệu đầu vào chặt chẽ bằng Zod/class-validator tại cả Frontend và Backend.
