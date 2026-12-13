---
trigger: always_on
---

# Systematic Workflow & Quality Engineering

## 1. Quy trình Phát triển (Plan-Writing & Feature Execution)
1. **Phân tích yêu cầu**: Xác định rõ User Story, tiêu chí hoàn thành (Acceptance Criteria), và các trường hợp biên (Edge cases - vd: học sinh chuyển lớp, giáo viên đổi tiết).
2. **Thiết kế Contract**: Định nghĩa DTO, Schema Zod, Prisma Schema trước khi code logic.
3. **Triển khai từng phần**: Backend API -> Test API qua unit/integration test -> Dựng UI Frontend -> Kết nối API -> Kiểm thử End-to-End.

## 2. Quy trình Gỡ lỗi 4 bước (Systematic Debugging)
Khi gặp lỗi hoặc bug từ người dùng:
1. **Thu thập dữ liệu thực tế**: Đọc chính xác log lỗi, request payload, stack trace, status code. Tuyệt đối không suy đoán.
2. **Khoanh vùng nguyên nhân (Root Cause)**: Xác định lỗi xảy ra ở đâu (DB Constraint, Middleware Auth, Frontend State, hay Mismatch Type).
3. **Thực hiện sửa đổi tối thiểu, chính xác**: Sửa đúng điểm nghẽn, tránh refactor lan man gây phát sinh lỗi mới.
4. **Kiểm chứng lại (Verification)**: Chạy test hoặc kiểm tra thủ công luồng tương tự để đảm bảo lỗi đã được giải quyết triệt để.
