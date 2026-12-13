---
trigger: always_on
---

# Bảo Mật Dữ Liệu Học Sinh & Quyền Riêng Tư (Nghị định 13/2023/NĐ-CP)

## 1. Nguyên Tắc Bảo Vệ Dữ Liệu Trẻ Em
- **Quyền riêng tư mặc định (Privacy by Design)**:
  - Thông tin học sinh (họ tên, ngày sinh, địa chỉ, số liên lạc, hình ảnh) là dữ liệu nhạy cảm.
  - Phụ huynh chỉ được xem hồ sơ và điểm số của con mình (quan hệ `parent_student_relations`).
  - Học sinh không được phép xem điểm số của các bạn khác trong lớp nếu nhà trường không bật chế độ công khai bảng danh dự.

## 2. Kiểm Soát Quyền Truy Cập (RBAC & ABAC)
- 4 Role chính: `SUPER_ADMIN`, `SCHOOL_ADMIN`, `TEACHER`, `PARENT`, `STUDENT`.
- Bổ sung vai trò phụ trách: `HOMEROOM_TEACHER` (GV Chủ nhiệm) có quyền duyệt đơn xin nghỉ, nhận xét học bạ; `SUBJECT_TEACHER` (GV Bộ môn) chỉ có quyền nhập điểm môn mình giảng dạy tại lớp được phân công.

## 3. Nhật Ký Kiểm Toán (Audit Trail)
- Mọi thao tác sau BẮT BUỘC phải ghi lại nhật ký:
  1. Thay đổi điểm số học sinh (ai sửa, lúc nào, giá trị cũ, giá trị mới, lý do sửa).
  2. Xuất danh sách thông tin cá nhân ra file Excel/PDF.
  3. Phê duyệt hoặc từ chối đơn xin nghỉ học.
- Dữ liệu mật khẩu mã hóa bằng `bcrypt`/`argon2`, token JWT sử dụng secret key riêng cho từng tenant hoặc rotation định kỳ.
