# CLASSO - CHÍNH SÁCH BẢO MẬT & PHÂN QUYỀN (SECURITY & COMPLIANCE)

## 1. Tuân Thủ Pháp Luật Việt Nam (Nghị định 13/2023/NĐ-CP)
- **Dữ liệu trẻ em (dưới 16 tuổi)**:
  - Phải có sự đồng ý của cha mẹ hoặc người giám hộ khi xử lý dữ liệu của học sinh.
  - Áp dụng nguyên tắc "Cần biết tối thiểu" (Need-to-know basis). Học sinh A và Phụ huynh A không thể xem thông tin, điểm số, bệnh lý của học sinh B.
  - Toàn bộ kênh truyền dữ liệu bắt buộc mã hóa qua HTTPS/TLS 1.3 và WebSocket Secure (WSS).

## 2. Kiểm Soát Phân Quyền (RBAC + ABAC)

### Ma trận truy cập dữ liệu:
1. **Super Admin (Quản trị viên nền tảng SaaS)**:
   - Tạo trường mới, cấp tài khoản School Admin.
   - Giám sát tài nguyên hệ thống, dung lượng lưu trữ.
2. **School Admin (Ban Giám Hiệu)**:
   - Toàn quyền đọc/ghi dữ liệu trong trường của mình (`school_id`).
   - Phê duyệt mở/khóa sổ điểm theo học kỳ.
3. **Teacher (Giáo viên)**:
   - **GV Chủ nhiệm**: Toàn quyền xem hồ sơ học sinh lớp chủ nhiệm, duyệt đơn xin nghỉ, nhận xét hạnh kiểm.
   - **GV Bộ môn**: Chỉ được nhập/sửa điểm môn học mình được phân công giảng dạy tại lớp đó.
4. **Parent (Phụ huynh)**:
   - Chỉ truy cập được dữ liệu của con mình thông qua bảng liên kết `parent_student_relations`.
   - Được phép gửi đơn xin nghỉ và nhắn tin trao đổi với giáo viên của con.
5. **Student (Học sinh)**:
   - Quyền chỉ đọc (Read-only) thời khóa biểu cá nhân, điểm số cá nhân, bài tập và thông báo lớp/trường.

## 3. Chính Sách Khóa Sổ Điểm & Chống Gian Lận (Grade Tampering Prevention)
- Khi giáo viên chỉnh sửa điểm đã nhập:
  - Bắt buộc điền lý do sửa điểm.
  - Hệ thống ghi lại bản ghi cũ và mới trong `audit_logs`.
  - Nếu sổ điểm đã bị BGH khóa, giáo viên không thể tự ý sửa điểm trừ khi gửi yêu cầu mở khóa và được BGH phê duyệt.
