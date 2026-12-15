# Báo cáo Kiểm toán Bảo mật & Cách ly Đa trường (Sprint 15 Security Audit)

- **Ngày kiểm toán**: 15/12/2026
- **Phạm vi**: `Classo-Backend` (NestJS + Prisma 23 bảng), `Classo-Frontend` (Next.js 14), `Classo-Mobile` (Flutter)
- **Chuẩn tham chiếu**: OWASP Top 10 (2021), Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân & dữ liệu trẻ em.

---

## 1. Kết quả kiểm tra Cách ly Đa trường (Multi-Tenant Isolation)

| Lớp bảo vệ | Cơ chế thực thi | Trạng thái |
| :--- | :--- | :---: |
| **PostgreSQL Schema** | 100% bảng nghiệp vụ (23/23) mang khóa ngoại `school_id` (`ON DELETE CASCADE`) và index `school_id`. | ✅ PASS |
| **JWT Context** | `schoolId`, `userId`, `role` được ký số trong JWT; API không tin `schoolId` từ request body/query. | ✅ PASS |
| **Service Isolation** | `AuditService`, `LearningService`, `GradesService`, `AttendanceService`, `LeaveRequestsService`, `NotificationsService`, `ChatService`, `TimetableService`, `FeedService` đều lọc `where: { schoolId }`. | ✅ PASS |
| **Cross-Tenant Test** | Kiểm chứng tự động bằng bộ test `src/common/security/tenant-isolation.spec.ts`. | ✅ PASS |

---

## 2. Tuân thủ Nghị định 13/2023/NĐ-CP (Bảo vệ Dữ liệu Trẻ em)

- **Phụ huynh (`PARENT`)**: Mọi truy vấn điểm danh, điểm số và nộp đơn nghỉ học đều xác minh liên kết `ParentStudentRelation(parentId, studentId, schoolId)` trước khi trả/ghi dữ liệu.
- **Học sinh (`STUDENT`)**: Chỉ xem được điểm số, bài tập và thời khóa biểu của chính mình; bị chặn hoàn toàn khỏi API gửi thông báo hoặc xem điểm học sinh khác.
- **Chat 1-1 riêng tư (`dm:<u1>_<u2>`)**: `ChatService` chặn triệt để bên thứ 3 (`ForbiddenException`) ở cả đọc lẫn gửi tin nhắn.
- **Nhật ký Kiểm toán (`AuditLog`)**: Ghi vết bắt buộc kèm `userId`, `schoolId`, `ipAddress`, `oldValue`, `newValue` cho các thao tác nhạy cảm (sửa điểm kèm lý do, khóa/mở khóa sổ điểm, duyệt/từ chối đơn nghỉ, nhập/xuất Excel, xóa học sinh, phát thông báo toàn trường, cấu hình trường).

---

## 3. Gia cố Bảo mật Hạ tầng & HTTP (Hardening bổ sung tại Sprint 15)

1. **HTTP Security Headers (Backend + Frontend)**:
   - Tắt header lộ công nghệ `X-Powered-By` trên cả Express (`Classo-Backend`) và Next.js (`poweredByHeader: false`).
   - Bổ sung đầy đủ: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`.
2. **Chống Brute-Force & Rate Limiting (`RateLimitGuard`)**:
   - Đăng ký `APP_GUARD` toàn cục (`200 req / phút / IP`) và siết chặt `POST /api/v1/auth/login` (`15 req / phút / IP`), trả chuẩn HTTP `429 Too Many Requests` kèm `X-RateLimit-*` và `Retry-After`.
3. **Ngăn rò rỉ dữ liệu hộp thư thông báo**:
   - Đã vá triệt để lỗi lọc danh mục nội bộ (`FEED_POST`, `CHAT_MESSAGE`) trong `NotificationsService.getInbox` & `getSentHistory`.
4. **Health Check Endpoint**:
   - Bổ sung `GET /api/v1/health` kiểm tra kết nối PostgreSQL thời gian thực phục vụ Docker Healthcheck & giám sát Production.
