---
trigger: always_on
paths:
  - "Classo-Backend/**"
  - "Classo-Infra/**"
---

# Multi-Tenant Architecture & Database Rules

## 1. Multi-Tenant Strategy
- **Mô hình**: Discriminator Column (`school_id`) kết hợp Row Level Security (RLS) hoặc Middleware Interceptor trên PostgreSQL.
- Mỗi bảng nghiệp vụ cốt lõi (`students`, `classes`, `grades`, `attendance`, `notifications`) BẮT BUỘC có cột `school_id UUID NOT NULL REFERENCES schools(id)`.
- **Global Tenant Context**: Sử dụng `AsyncLocalStorage` trong NestJS để gắn `tenantId` từ JWT payload vào context của mọi request.
- **Repository Pattern**: Mọi câu query (Select, Update, Delete) PHẢI tự động filter theo `school_id`, tránh rò rỉ dữ liệu chéo giữa các trường.

## 2. Chuẩn thiết kế API
- RESTful conventions kết hợp Swagger/OpenAPI docs cho mọi module.
- Format phản hồi chuẩn:
```typescript
interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  timestamp: string;
}
```
- Phân trang chuẩn với `limit`, `page`, `sortBy`, `sortOrder`.

## 3. Realtime & Queues
- NestJS Gateway sử dụng `@WebSocketGateway` xác thực qua JWT token.
- Room phân tách: `school:{schoolId}`, `class:{classId}`, `user:{userId}`.
- Tác vụ nặng (Gửi thông báo toàn trường, Import/Export file Excel hàng ngàn học sinh) PHẢI đẩy vào BullMQ chạy nền trên Redis.
