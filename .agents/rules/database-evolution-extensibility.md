---
trigger: always_on
paths:
  - "Classo-Backend/prisma/**"
  - "docs/01-THIET-KE-CO-SO-DU-LIEU.md"
---

# QUY TẮC MỞ RỘNG VÀ THIẾT KẾ CƠ SỞ DỮ LIỆU (DATABASE EVOLUTION & EXTENSIBILITY RULES)

> **MỤC ĐÍCH**: Bản quy chuẩn bắt buộc cho AI/Dev khi tạo mới bảng, sửa đổi cột hoặc mở rộng tính năng liên kết với CSDL cũ trong tương lai. Đảm bảo 100% dữ liệu cũ không bị mất và hệ thống không bị gián đoạn.

---

## 1. NGUYÊN TẮC "MỎ NEO" (CORE ANCHOR ARCHITECTURE)
1. **Các bảng Mỏ neo bất biến**: `schools`, `users`, `students`, `teachers`, `classes`, `academic_years`.
2. **Quy chuẩn tính năng mới**:
   - Khi phát triển phân hệ mới (vd: Thu học phí, Y tế học đường, Xe buýt, Thư viện, Điểm danh thẻ từ...): **BẮT BUỘC tạo bảng vệ tinh mới** và liên kết khóa ngoại (`Foreign Key`) trỏ về các bảng mỏ neo.
   - Tuyệt đối không nhồi nhét quá nhiều logic không liên quan vào các bảng cốt lõi (tránh God Table).

---

## 2. NGUYÊN TẮC BẢO TOÀN DỮ LIỆU & TƯƠNG THÍCH NGƯỢC (ZERO-DOWNTIME / NON-BREAKING)
1. **Khi thêm cột mới vào bảng đã có dữ liệu**:
   - Cột mới **BẮT BUỘC** phải là tùy chọn (`nullable?`) hoặc phải có giá trị mặc định (`@default(...)`).
   - *CẤM*: Thêm cột `NOT NULL` mà không có `@default` vào bảng đang chứa dữ liệu (gây crash migration).
2. **Khi đổi tên hoặc xóa cột/bảng**:
   - Không được xóa đột ngột (Drop Column/Table).
   - Quy trình 2 bước:
     - Bước 1: Thêm cột mới song song, đánh dấu cột cũ là `@deprecated`.
     - Bước 2: Chuyển toàn bộ code sang đọc/ghi cột mới, sau 1-2 phiên bản mới tiến hành dọn dẹp cột cũ.
3. **Tận dụng cột Semi-Structured `settings Json?`**:
   - Với các cấu hình động, cài đặt tùy chọn của từng trường (như giờ vào học, định dạng số hóa đơn...), lưu trực tiếp vào JSONB thay vì tạo cột mới liên tục.

---

## 3. NGUYÊN TẮC MULTI-TENANT BẮT BUỘC CHO MỌI BẢNG MỚI
Mọi bảng nghiệp vụ mới được tạo ra trong tương lai **BẮT BUỘC PHẢI CÓ**:
```prisma
schoolId  String  @map("school_id")
school    School  @relation(fields: [schoolId], references: [id], onDelete: Cascade)

@@index([schoolId]) // Bắt buộc đánh index theo schoolId để tối ưu tốc độ lọc dữ liệu
```
Tuyệt đối không tạo bảng nghiệp vụ độc lập mà không gắn với `schoolId` (trừ bảng cấu hình hệ thống toàn cục của Super Admin).

---

## 4. QUY TRÌNH 4 BƯỚC KHI THỰC HIỆN MIGRATION CSDL
Mỗi khi người dùng yêu cầu mở rộng CSDL hoặc thêm tính năng:
1. **Bước 1 - Phân tích liên kết**: Xác định tính năng mới cần liên kết với Học sinh (`studentId`), Lớp học (`classId`), Giáo viên (`teacherId`) hay Người dùng (`userId`) nào.
2. **Bước 2 - Khai báo trong `schema.prisma`**:
   - Đặt tên model chuẩn danh từ hoa (PascalCase), tên bảng dạng số nhiều (`@@map("table_names")`).
   - Thiết lập Index và Cascade Delete phù hợp.
3. **Bước 3 - Thực thi Migration có tên mô tả rõ ràng**:
   ```bash
   npx prisma migrate dev --name <ten_tinh_nang_ngan_gon_bang_tieng_anh>
   # Ví dụ: npx prisma migrate dev --name add_fee_payment_module
   ```
4. **Bước 4 - Đồng bộ Types & Audit Trail**:
   - Chạy `prisma generate` để sinh TypeScript types.
   - Nếu tính năng mới liên quan đến tiền bạc, điểm số hoặc xóa dữ liệu nhạy cảm, **BẮT BUỘC ghi log vào bảng `audit_logs`**.
