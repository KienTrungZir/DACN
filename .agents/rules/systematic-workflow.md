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

## 3. Quy tắc Đồng bộ Git & Ghi chú Chi tiết Bắt buộc (Mandatory Git Sync Policy)
Sau mỗi lần hoàn thành một tính năng, sửa lỗi (fix), hoặc hoàn tất một đầu việc mà người dùng giao:
1. **Kiểm tra Build & Test**: Đảm bảo `Classo-Backend` và `Classo-Frontend` build/test sạch sẽ, không đẩy mã lỗi hoặc tệp nhạy cảm (`.env`, `certs/`, `node_modules/`).
2. **Cập nhật Ký ức Dự án**: Ghi nhật ký chi tiết những gì đã thực hiện vào `PROJECT_STATUS.md` (và `README.md` nếu có thay đổi kiến trúc/hướng dẫn chạy).
3. **Commit Chi tiết**: Sử dụng chuẩn Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`...) với phần **body liệt kê chi tiết** từng phân hệ, API, bảng CSDL, màn hình UI đã thêm mới hoặc chỉnh sửa.
4. **Push Ngay Lên GitHub**: Luôn đẩy bản cập nhật mới nhất lên remote `origin` (`https://github.com/KienTrungZir/DACN.git`, nhánh `main`) và báo lại mã commit + tóm tắt chi tiết cho người dùng.
