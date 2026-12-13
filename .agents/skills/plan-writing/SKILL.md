---
name: plan-writing
description: Lập kế hoạch chi tiết, chia nhỏ tính năng thành các task khả thi, xác định rủi ro và tiêu chí kiểm thử cho dự án Classo. Dùng trước khi bắt đầu bất kỳ module lớn nào (Auth, Điểm danh, Bảng điểm, Chat, Import Excel).
---

# Plan-Writing Skill for Classo

Khi nhận một tính năng lớn hoặc một giai đoạn mới:
1. **Mục tiêu tính năng (Objective)**: Tính năng phục vụ ai (Học sinh, Phụ huynh, Giáo viên hay Admin)? Giải quyết bài toán gì?
2. **Thiết kế Dữ liệu (Data Model)**: Bảng nào cần tạo hoặc sửa? Khóa ngoại và quan hệ ra sao? Có ràng buộc `school_id` không?
3. **Phân chia Task kỹ thuật**:
   - Task 1: Backend DTO, Service, Controller, Unit Test.
   - Task 2: Frontend Components, State Management, API Integration.
   - Task 3: Edge cases, validation lỗi, thông báo UX.
4. **Tiêu chuẩn hoàn thành (Definition of Done)**: Kiểm thử đầy đủ, không có lỗi console, giao diện chuẩn responsive.
