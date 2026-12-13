# Classo-Backend Guidelines

## Tech Stack
- Framework: NestJS (TypeScript)
- Database ORM: Prisma ORM với PostgreSQL 16
- Realtime: `@nestjs/websockets` + Socket.io
- Caching & Queues: Redis 7 + `@nestjs/bullmq`
- Security: Passport JWT, Helmet, Rate-limiting, Argon2

## Key Architectural Rules
1. Mọi truy vấn DB bắt buộc lọc theo `schoolId` lấy từ request tenant context.
2. DTO validation sử dụng `class-validator` và `class-transformer`.
3. Kiểm tra quyền truy cập thông qua Custom Decorators: `@Roles()`, `@SchoolScope()`.
4. Không bao giờ trả về trường `password_hash` trong bất kỳ response nào.
5. **Mở rộng CSDL**: Tuân thủ quy tắc tại `.agents/rules/database-evolution-extensibility.md` (Cột mới phải nullable/default, giữ nguyên mỏ neo, migration an toàn).
