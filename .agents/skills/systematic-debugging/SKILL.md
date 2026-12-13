---
name: systematic-debugging
description: Kỹ năng điều tra và khắc phục sự cố có phương pháp, theo dõi logs, phân tích stacktrace, tái hiện lỗi và kiểm tra triệt để không đoán mò trong dự án Classo.
---

# Systematic Debugging Skill for Classo

Khi xử lý bất kỳ lỗi nào trong hệ thống:
1. **Quan sát & Đọc Log**:
   - Trích xuất payload, status code, error message từ NestJS logger hoặc browser console.
2. **Khoanh vùng & Giả thuyết (Hypothesis)**:
   - Nguyên nhân thuộc tầng nào? (Database constraint, Auth token expire, Zod validation failure, Network socket disconnect).
3. **Thực nghiệm & Kiểm chứng**:
   - Chạy lệnh hoặc viết test nhỏ để tái hiện lỗi.
4. **Áp dụng bản vá & Đảm bảo Regression-free**:
   - Sửa lỗi tại nguyên nhân gốc rễ (Root Cause), kiểm tra lại các tính năng liên quan.
