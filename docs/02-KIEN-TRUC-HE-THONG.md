# CLASSO - KIẾN TRÚC HỆ THỐNG KỸ THUẬT (TECHNICAL ARCHITECTURE)

## 1. Sơ Đồ Kiến Trúc Tổng Thể

```
                      +------------------------------------------+
                      |         NGINX REVERSE PROXY / SSL        |
                      +--------------------+---------------------+
                                           |
                    +----------------------+----------------------+
                    |                                             |
         +----------v-----------+                    +------------v------------+
         |     NEXT.JS WEB      |                    |     EXPO MOBILE APP     |
         | (Admin/Teacher/Parent|                    | (Parent & Student App)  |
         |  Student Dashboard)  |                    | (iOS / Android)         |
         +----------+-----------+                    +------------+------------+
                    |                                             |
                    +----------------------+----------------------+
                                           | HTTPS / WSS
                                           |
                      +--------------------v---------------------+
                      |           NESTJS BACKEND API             |
                      |   - Auth Guard (JWT + Tenant ID)         |
                      |   - Multi-Tenant RLS Interceptor         |
                      |   - WebSocket Gateway (Realtime)         |
                      |   - Excel Bulk Import / Export Worker    |
                      +----------+--------------------+----------+
                                 |                    |
                    +------------v----+          +----v-------------+
                    |   POSTGRESQL    |          |   REDIS CLUSTER  |
                    |   - Multi-Tenant|          |   - Cache        |
                    |   - Schema/Row  |          |   - Session      |
                    |   - Audit Logs  |          |   - BullMQ Queue |
                    +-----------------+          |   - WS Pub/Sub   |
                                                 +------------------+
```

## 2. Thiết Kế Các Module Trong NestJS (`Classo-Backend`)
- `auth`: Đăng nhập, cấp phát JWT mang thông tin `{userId, schoolId, roles}`, Refresh token, Quên mật khẩu qua OTP SMS/Email.
- `tenant`: Quản lý danh sách trường, cấu hình riêng của từng trường (logo, niên khóa hiện tại).
- `academic`: Quản lý năm học, học kỳ, khối, lớp, môn học, phân công giảng dạy.
- `students`: Hồ sơ học sinh, phân lớp, liên kết phụ huynh.
- `attendance`: Điểm danh, push notification trạng thái vắng, thống kê chuyên cần.
- `leave-requests`: Quy trình phụ huynh gửi đơn xin nghỉ -> Giáo viên duyệt.
- `grades`: Bảng điểm, nhập điểm Excel-style, khóa sổ điểm, tính điểm tổng kết.
- `notifications`: Hệ thống thông báo đẩy, broadcast theo trường/khối/lớp.
- `chat`: WebSocket gateway hỗ trợ phòng chat lớp học và chat 1-1.
- `audit`: Middleware tự động lưu vết các hành động nhạy cảm.

## 3. Kiến Trúc Next.js App Router (`Classo-Frontend`)
- Cấu trúc thư mục theo phân quyền (Route Groups):
  - `(auth)`: Login, Register, Forgot Password
  - `(admin)`: Dashboard BGH, Quản lý trường, Phân công, Thống kê
  - `(teacher)`: Quản lý lớp chủ nhiệm, Điểm danh, Nhập điểm, Duyệt đơn
  - `(parent)`: Xem điểm, Điểm danh con, Nộp đơn nghỉ, Tin nhắn GV
  - `(student)`: Thời khóa biểu, Kết quả học tập, Bài tập
- Thư viện UI cốt lõi: Tailwind CSS, Radix UI (Shadcn UI), Lucide Icons, TanStack Table (xử lý bảng dữ liệu lớn), Recharts (biểu đồ thống kê).
