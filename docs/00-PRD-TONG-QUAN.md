# CLASSO - BẢN ĐẶC TẢ YÊU CẦU SẢN PHẨM (PRD)

## 1. Tầm nhìn & Mục tiêu
Classo là hệ thống thông tin giáo dục thông minh và sổ liên lạc điện tử đa trường (Multi-tenant SaaS), cung cấp trải nghiệm số hóa toàn diện cho Nhà trường, Giáo viên, Phụ huynh và Học sinh.

---

## 2. Ma trận Phân quyền & Tính năng theo 4 Nhóm người dùng

| Tính năng cốt lõi | Ban Giám Hiệu / Admin | Giáo Viên (Chủ nhiệm / Bộ môn) | Phụ Huynh | Học Sinh |
| :--- | :--- | :--- | :--- | :--- |
| **Quản lý trường, lớp, năm học** | Toàn quyền cấu hình | Xem phân công | Không | Không |
| **Hồ sơ học sinh & Import Excel** | CRUD toàn trường | Xem lớp mình dạy | Xem thông tin con mình | Xem thông tin bản thân |
| **Điểm danh & Báo vắng** | Báo cáo toàn trường | Điểm danh theo tiết/ngày, duyệt đơn | Gửi đơn xin nghỉ, nhận tin điểm danh | Xem lịch sử điểm danh |
| **Sổ điểm & Đánh giá** | Khóa sổ điểm, xem báo cáo | Nhập/sửa điểm môn phụ trách, nhận xét | Xem bảng điểm con, nhận xét GV | Xem điểm số bản thân |
| **Thời khóa biểu & Lịch thi** | Lập/duyệt TKB toàn trường | Xem lịch dạy cá nhân | Xem TKB của con | Xem TKB cá nhân |
| **Chat & Hộp thư thông báo** | Phát tin toàn trường/khối | Chat với phụ huynh theo lớp | Chat với GVCN/GVBM | Nhận thông báo lớp/trường |
| **Bảo mật & Nhật ký (Audit Log)** | Xem log sửa điểm, xuất file | Không | Không | Không |

---

## 3. Các Phân hệ Nghiệp vụ Chi tiết

### Phân hệ 1: Quản trị Trường học & Dữ liệu Nền tảng
- Quản lý cơ sở trường học (School Profile, Logo, Hotline, Địa chỉ).
- Niên khóa (Academic Year) và Học kỳ (Semester 1, Semester 2).
- Khối (Grade: 1-12) và Lớp học (Class: 10A1, 10A2,...).
- Phân công chuyên môn: Gán GVCN cho lớp, gán GV bộ môn theo từng môn học và lớp.
- Import/Export dữ liệu hàng loạt: Hỗ trợ template Excel chuẩn hóa danh sách học sinh, danh sách giáo viên, điểm số.

### Phân hệ 2: Điểm danh & Nghỉ học Realtime
- **Điểm danh thông minh**: GVCN hoặc GV bộ môn mở danh sách lớp trên Web/Mobile, tích chọn nhanh trạng thái (`Có mặt`, `Nghỉ có phép`, `Nghỉ không phép`, `Đi muộn`).
- **Realtime Alert**: Ngay khi GV bấm "Lưu điểm danh", hệ thống tự động đẩy thông báo (Push notification / In-app notification) đến điện thoại của phụ huynh có con vắng mặt hoặc đi muộn.
- **Đơn xin phép nghỉ học**: Phụ huynh nộp đơn trực tuyến (chọn ngày nghỉ, lý do, ảnh giấy khám bệnh). GVCN nhận được thông báo, bấm "Phê duyệt" hoặc "Từ chối" kèm lời nhắn. Trạng thái tự động liên kết vào bảng điểm danh ngày hôm đó.

### Phân hệ 3: Quản lý Điểm số & Đánh giá Học tập
- Hỗ trợ các hình thức đánh giá theo Thông tư của Bộ GD&ĐT:
  - Đánh giá thường xuyên (Kiểm tra miệng, 15 phút).
  - Đánh giá định kỳ (Giữa kỳ, Cuối kỳ).
  - Đánh giá bằng nhận xét (Áp dụng cho cấp tiểu học hoặc các môn nghệ thuật/thể chất).
- Tự động tính điểm trung bình môn, điểm trung bình học kỳ và xếp loại học lực, hạnh kiểm.
- Cơ chế khóa sổ điểm: BGH có quyền đóng/mở cổng nhập điểm theo đợt để đảm bảo tính minh bạch.

### Phân hệ 4: Kênh Giao tiếp & Sổ liên lạc Điện tử
- Bảng tin trường (School Feed): Đăng tải tin tức, hoạt động ngoại khóa, thông báo khẩn cấp (nghỉ bão, lịch tiêm chủng).
- Hộp thư lớp học: GVCN gửi thông báo chung cho toàn thể phụ huynh trong lớp.
- Chat 1-1: Phụ huynh nhắn tin trao đổi trực tiếp với GVCN hoặc GVBM trong khung giờ quy định.
