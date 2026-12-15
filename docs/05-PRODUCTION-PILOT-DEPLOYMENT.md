# Hướng dẫn Đóng gói Docker Production & Triển khai Chạy thử Pilot (Sprint 16)

## 1. Kiến trúc Triển khai Production (5 Container)

```text
Internet (HTTPS / Cloudflare Tunnel / Certbot SSL)
       │
       ▼
[classo-prod-nginx :80]  ──► /            ──► [classo-prod-frontend :3100] (Next.js Standalone)
                         ──► /api/        ──► [classo-prod-backend  :4100] (NestJS + Prisma)
                         ──► /socket.io/  ──► [classo-prod-backend  :4100] (WebSocket Upgrade)
                                                    │              │
                                                    ▼              ▼
                                      [classo-prod-postgres]  [classo-prod-redis]
```

- **An toàn mặc định**: PostgreSQL (`5432`) và Redis (`6379`) chỉ nằm trong mạng nội bộ `classo-prod-network`, không mở cổng trực tiếp ra Internet.
- **Non-root containers**: Cả `Classo-Backend` (`user: classo`) và `Classo-Frontend` (`user: nextjs`) chạy bằng tài khoản không có quyền root.
- **Tự động Migration & Healthcheck**: Container Backend tự chạy `npx prisma migrate deploy` trước khi khởi động và công bố `GET /api/v1/health`.

---

## 2. Các bước Triển khai trên Server Pilot (Ubuntu / Linux / Windows Docker)

### Bước 1: Chuẩn bị biến môi trường Production
```bash
cp Classo-Infra/.env.prod.example Classo-Infra/.env.prod
```
Chỉnh sửa `Classo-Infra/.env.prod` và sinh khóa bí mật mạnh:
```bash
openssl rand -hex 32   # Dùng cho JWT_SECRET và JWT_REFRESH_SECRET
```

### Bước 2: Build & Khởi chạy toàn bộ cụm Production
```bash
pnpm prod:up
# Hoặc:
docker compose --env-file Classo-Infra/.env.prod -f Classo-Infra/docker-compose.prod.yml up -d --build
```

### Bước 3: Kiểm tra Healthcheck & Nạp dữ liệu khởi tạo (nếu trường mới)
```bash
docker compose -f Classo-Infra/docker-compose.prod.yml ps
curl -i http://localhost/api/v1/health
```

### Bước 4: Bật HTTPS (SSL) cho trường chạy thử Pilot
- **Cách 1 (Khuyến nghị — Zero-Trust)**: Kết nối **Cloudflare Tunnel (`cloudflared`)** trỏ trực tiếp vào `http://localhost:80` (Nginx) — tự động có SSL Full Strict, WAF và chống DDoS.
- **Cách 2 (VPS trực tiếp)**: Cài Certbot / Nginx SSL ngoài host proxy về `127.0.0.1:80` với chứng chỉ Let's Encrypt gia hạn tự động.

---

## 3. Quy trình Sao lưu & Phục hồi CSDL (Backup & Restore)

```bash
# Sao lưu PostgreSQL định kỳ (nên gắn cron hàng đêm lúc 02:00)
docker exec classo-prod-postgres pg_dump -U classo_admin classo_db | gzip > backup_$(date +%F).sql.gz

# Phục hồi khi cần thiết
gunzip -c backup_2026-12-15.sql.gz | docker exec -i classo-prod-postgres psql -U classo_admin -d classo_db
```

---

## 4. Checklist Bàn giao Chạy thử Pilot cho 1–2 Trường học
- [x] Đã kiểm tra `GET /api/v1/health` trả `{"status":"ok","database":"up"}`.
- [x] Đã xác nhận Security Headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, ẩn `X-Powered-By`).
- [x] Đã tạo tài khoản `SCHOOL_ADMIN` riêng cho từng trường (`school_id` tách biệt hoàn toàn).
- [x] Đã thiết lập Niên khóa, Học kỳ, Danh mục Môn học trong `/admin/settings` và Import danh sách Học sinh bằng file mẫu Excel chuẩn Bộ GD&ĐT tại `/admin/students/import`.
- [x] Đã cài đặt ứng dụng `Classo-Mobile` (Android APK / iOS TestFlight) trỏ `CLASSO_API_URL` về domain HTTPS của trường.
