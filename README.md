<div align="center">

# 🎓 CLASSO — Nền tảng Quản lý Trường học & Sổ Liên Lạc Điện Tử Thông Minh

**Multi-Tenant School Management & Smart Communication Platform**

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-10.3-E0234E?style=for-the-badge&logo=nestjs)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.14-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Flutter](https://img.shields.io/badge/Flutter-Dart-02569B?style=for-the-badge&logo=flutter&logoColor=white)](https://flutter.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

[Tổng quan](#-tổng-quan-dự-án) •
[Tính năng](#-tính-năng-theo-4-nhóm-người-dùng) •
[Kiến trúc](#-kiến-trúc-hệ-thống) •
[Cài đặt Local](#-hướng-dẫn-cài-đặt--chạy-local) •
[Tài khoản Demo](#-tài-khoản-demo--đường-dẫn) •
[Tài liệu](#-tài-liệu--lộ-trình)

</div>

---

## 📖 Tổng quan dự án

**Classo** là nền tảng quản lý trường học và sổ liên lạc điện tử đa trường (**Multi-tenant SaaS**) kết nối trực tiếp 4 nhóm người dùng trong hệ sinh thái giáo dục: **Ban Giám Hiệu**, **Giáo viên**, **Phụ huynh**, và **Học sinh**.

Hệ thống được thiết kế theo mô hình **Monorepo**, tách biệt dữ liệu triệt để giữa các trường bằng định danh `school_id`, hỗ trợ giao tiếp thời gian thực (**WebSocket**), xử lý tác vụ nền (**BullMQ / Redis**), và tuân thủ nghiêm ngặt **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân & dữ liệu trẻ em.

### Điểm nổi bật
- **Kiến trúc đa trường (Multi-tenant Isolation)**: Mọi thực thể nghiệp vụ cốt lõi đều gắn `school_id` và kiểm soát quyền truy cập ở tầng Guard + Service.
- **Sổ điểm điện tử Zero-Lag**: Trải nghiệm nhập điểm nhanh như Excel (điều hướng phím mũi tên `↑ ↓ ← →`, `Enter` lưu & chuyển dòng, tính ĐTB có trọng số real-time, khóa sổ theo học kỳ).
- **Điểm danh 1-chạm & Đơn xin nghỉ tự đồng bộ**: Giáo viên điểm danh theo lớp, tự động đồng bộ đơn nghỉ học đã duyệt từ Phụ huynh và phát cảnh báo vắng mặt realtime.
- **Giao tiếp đa kênh Realtime**: Thông báo phân cấp (Toàn trường / Khối / Lớp / Cá nhân), Bảng tin trường học (School Feed), Thời khóa biểu, và Chat lớp / Chat 1-1.
- **Kiểm toán đầy đủ (Audit Trail)**: Tự động ghi nhật ký kiểm toán mọi thao tác nhạy cảm (sửa điểm kèm lý do, khóa sổ, duyệt đơn nghỉ, Import/Export Excel, gửi thông báo toàn trường).
- **Đa nền tảng Web + Mobile**: Web App (Next.js 14) cho cả 4 vai trò và Mobile App (Flutter Material 3) đồng bộ 1:1 từ Figma Design System.

---

## 👥 Tính năng theo 4 nhóm người dùng

| Nhóm người dùng | Các phân hệ & tính năng chính |
| :--- | :--- |
| **🏫 Ban Giám Hiệu / Admin** | Quản lý niên khóa, khối & lớp học; Quản lý hồ sơ giáo viên & ma trận phân công giảng dạy; Hồ sơ học sinh & liên kết phụ huynh; Import/Export Excel hàng loạt (validate Zod + BullMQ); Xếp thời khóa biểu; Khóa sổ điểm theo học kỳ; Thống kê học lực toàn trường; Nhật ký kiểm toán (Audit Log); Trung tâm phát thông báo toàn trường. |
| **👩‍🏫 Giáo Viên (GVCN & Bộ môn)** | Điểm danh 1-chạm theo lớp (Có mặt / Vắng phép / Không phép / Đi muộn) + báo vắng realtime; Duyệt/từ chối đơn xin nghỉ học (tự động cập nhật chuyên cần); Sổ điểm điện tử Excel-like (bắt buộc nhập lý do khi sửa điểm đã lưu); Gửi thông báo lớp/phụ huynh; Chat nhóm lớp & Chat 1-1 với phụ huynh. |
| **👨‍👩‍👧 Phụ Huynh** | Theo dõi chuyên cần của con theo thời gian thực; Xem bảng điểm chi tiết & nhận xét từng môn; Nộp đơn xin nghỉ học trực tuyến & theo dõi trạng thái duyệt; Nhận hộp thư thông báo từ Nhà trường/GV; Xem Bảng tin trường học; Chat trực tiếp với GVCN/GV bộ môn. |
| **🎒 Học Sinh** | Tra cứu Thời khóa biểu cá nhân theo tuần; Xem bảng điểm riêng tư của bản thân; Theo dõi bài tập về nhà & lịch thi; Xem thông báo Trường/Lớp/CLB, Bảng tin & tham gia Chat lớp. |

---

## 🏗️ Kiến trúc hệ thống

```mermaid
flowchart LR
    subgraph Clients["Giao diện người dùng"]
        Web["Classo-Frontend<br/>Next.js 14 · Tailwind · Shadcn UI<br/>(Port 3100)"]
        Mobile["Classo-Mobile<br/>Flutter & Dart · go_router<br/>(Android / iOS)"]
    end

    subgraph Backend["Classo-Backend (NestJS · Port 4100)"]
        API["REST API + Swagger<br/>JWT · RBAC/ABAC · Multi-tenant"]
        WS["Realtime Gateway<br/>Socket.io (/realtime)"]
        Worker["Background Workers<br/>BullMQ (Excel, Alerts, Push)"]
    end

    subgraph Infra["Classo-Infra (Docker Compose)"]
        PG[("PostgreSQL 16<br/>23 bảng Prisma ORM<br/>(Port 5433)")]
        RD[("Redis 7<br/>Cache · Pub/Sub · Queue<br/>(Port 6379)")]
        ADM["Adminer DB UI<br/>(Port 8082)"]
    end

    Web -->|REST / WebSocket| API
    Web -->|Socket.io| WS
    Mobile -->|REST / WebSocket| API
    API --> PG
    API --> RD
    WS --> RD
    Worker --> RD
    Worker --> PG
    ADM --> PG
```

---

## 🛠️ Công nghệ sử dụng (Tech Stack)

- **Monorepo**: `pnpm` Workspaces
- **Frontend Web (`Classo-Frontend`)**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI, TanStack Query & TanStack Table, React Hook Form + Zod, Zustand, Framer Motion, Socket.io Client.
- **Backend API (`Classo-Backend`)**: NestJS 10, TypeScript, Prisma ORM 5, PostgreSQL 16, Redis 7, BullMQ, Socket.io WebSockets, Argon2 Password Hashing, Passport JWT, ExcelJS, Swagger/OpenAPI, Jest.
- **Mobile App (`Classo-Mobile`)**: Flutter & Dart (Layered Architecture), Material 3 (`ClassoTheme`), `go_router` (`StatefulShellRoute`), `package:http`.
- **Hạ tầng (`Classo-Infra`)**: Docker Compose (`postgres:16-alpine`, `redis:7-alpine`, `adminer:latest`).
- **UI/UX Design**: [Figma — Classo Web & Mobile UI Design System](https://www.figma.com/design/1WaGMz9J8fCIQ5k6dsoX5S).

---

## 📂 Cấu trúc Monorepo

```text
Classo/
├── Classo-Backend/          # NestJS REST API, WebSocket Gateway, BullMQ Workers, Prisma Schema & Seed
│   ├── prisma/              # schema.prisma (23 bảng multi-tenant), migrations/, seed.ts
│   └── src/                 # auth, academic (schools/years/classes/subjects/teachers), students, attendance,
│                            # leave-requests, grades, learning (homeworks/exams), audit, notifications, feed, timetable, chat, realtime
├── Classo-Frontend/         # Next.js 14 App Router (/login, /admin/*, /teacher/*, /parent/*, /student, /feed, /chat)
├── Classo-Mobile/           # Flutter App cho Phụ huynh & Học sinh (Android / iOS)
├── Classo-Infra/            # Docker Compose (PostgreSQL 16, Redis 7, Adminer)
├── docs/                    # Tài liệu PRD, Thiết kế CSDL, Kiến trúc, Bảo mật & Roadmap 16 Sprint
├── PROJECT_STATUS.md        # Theo dõi tiến độ chi tiết từng Sprint & Nhật ký phát triển
├── package.json             # Scripts quản lý toàn bộ Monorepo
└── pnpm-workspace.yaml      # Cấu hình pnpm workspace
```

---

## 🚀 Hướng dẫn cài đặt & chạy Local

### 1. Yêu cầu môi trường
- **Node.js** `>= 20.x` và **pnpm** `>= 9.x`
- **Docker Desktop** (để chạy PostgreSQL 16, Redis 7, Adminer)
- *(Tùy chọn cho Mobile)* **Flutter SDK** & **Android Studio / Xcode**

### 2. Clone dự án & cài đặt dependencies
```bash
git clone https://github.com/KienTrungZir/DACN.git
cd DACN
pnpm install
```

### 3. Cấu hình biến môi trường Backend
Sao chép file mẫu `.env.example` thành `.env` trong `Classo-Backend`:
```bash
cp Classo-Backend/.env.example Classo-Backend/.env
```
*(Chỉnh sửa `DATABASE_URL` hoặc các khóa `JWT_SECRET` trong `Classo-Backend/.env` khớp với cấu hình trong `Classo-Infra/docker-compose.yml`.)*

### 4. Khởi động Hạ tầng (PostgreSQL, Redis, Adminer)
```bash
pnpm infra:up
```
- **PostgreSQL 16**: `localhost:5433`
- **Redis 7**: `localhost:6379`
- **Adminer (Quản trị DB)**: http://localhost:8082

### 5. Khởi tạo CSDL (Prisma Migrate & Seed dữ liệu mẫu)
```bash
cd Classo-Backend
pnpm prisma:generate
pnpm prisma:migrate
npx prisma db seed
cd ..
```

### 6. Chạy Backend & Frontend
Mở 2 terminal riêng biệt tại thư mục gốc:
```bash
# Terminal 1 — Backend NestJS (http://localhost:4100)
pnpm dev:backend

# Terminal 2 — Frontend Next.js (http://localhost:3100)
pnpm dev:frontend
```

### 7. Chạy ứng dụng Mobile (Flutter — Tùy chọn)
```bash
cd Classo-Mobile
flutter create . --platforms=android,ios
flutter pub get
flutter run
```

---

## 🔑 Tài khoản Demo & Đường dẫn

Sau khi chạy `npx prisma db seed`, hệ thống tự tạo sẵn dữ liệu mẫu chuẩn Cấp 1 cho **Trường Tiểu học Kim Đồng (`TH-KD`)**, Niên khóa `2026-2027`, Khối 1–5 (6 lớp `1A1`, `2A1`, `3A1`, `4A1`, `5A1`, `5A2` · **32 học sinh**, **10 giáo viên**, **27 phụ huynh**, 9 môn GDPT 2018) cùng các tài khoản đại diện (mật khẩu chung: `Password@123`):

| Vai trò | Số điện thoại | Email | Họ tên |
| :--- | :--- | :--- | :--- |
| **Ban Giám Hiệu (`SCHOOL_ADMIN`)** | `0900000002` | `hieutruong@kimdong.edu.vn` | Cô Nguyễn Thị Lan Hương (Hiệu trưởng) |
| **Giáo Viên Chủ Nhiệm 5A1 (`TEACHER`)** | `0900000003` | `tranmai@kimdong.edu.vn` | Cô Trần Thị Mai (GVCN Lớp 5A1) |
| **Giáo Viên Chủ Nhiệm 1A1 (`TEACHER`)** | `0900000010` | `ngocanh@kimdong.edu.vn` | Cô Phạm Ngọc Ánh (GVCN Lớp 1A1) |
| **Phụ Huynh 2 con (`PARENT`)** | `0900000004` | `ph.tranminh@gmail.com` | Anh Trần Văn Minh (con Minh Khang 5A1 & Ngọc Hân 2A1) |
| **Học Sinh (`STUDENT`)** | `0900000005` | — | Trần Minh Khang (Lớp 5A1) |

### Các đường dẫn Local chính
- **Frontend Web**: http://localhost:3100
  - Đăng nhập hệ thống: `/login`
  - Cổng Ban Giám Hiệu: `/admin`, `/admin/classes`, `/admin/teachers`, `/admin/students`, `/admin/students/import`, `/admin/timetable`, `/admin/notifications`, `/admin/audit`, `/admin/settings`
  - Cổng Giáo Viên: `/teacher/attendance`, `/teacher/leave-requests`, `/teacher/grades`, `/teacher/notifications`
  - Cổng Phụ Huynh: `/parent`, `/parent/leave-requests`, `/parent/grades`, `/parent/notifications`
  - Cổng Học Sinh: `/student`
  - Dùng chung: `/feed` (Bảng tin trường học), `/chat` (Nhắn tin Realtime)
- **Backend API**: http://localhost:4100/api/v1
- **Swagger API Docs**: http://localhost:4100/api/docs
- **Adminer DB UI**: http://localhost:8082

---

## 🧪 Kiểm thử & Build

```bash
# Chạy toàn bộ Unit & Security Tests Backend (11 suites / 46 tests)
pnpm --filter classo-backend test

# Build Production toàn bộ Monorepo (Backend + Frontend)
pnpm build:all

# Chạy test Flutter (khi đã cài Flutter SDK)
cd Classo-Mobile && flutter test
```

---

## 🔒 Bảo mật & Tuân thủ Nghị định 13/2023/NĐ-CP

- **Cách ly dữ liệu đa trường (`school_id`)**: Toàn bộ truy vấn dữ liệu được ràng buộc theo `schoolId` lấy trực tiếp từ JWT payload.
- **Bảo vệ dữ liệu trẻ em**: Phụ huynh chỉ được phép truy cập hồ sơ, điểm danh, điểm số của con mình qua quan hệ `parent_student_relations`; Học sinh chỉ xem điểm của bản thân; Chat 1-1 chặn truy cập từ bên thứ 3.
- **Mã hóa & Kiểm toán**: Mật khẩu mã hóa bằng **Argon2**; mọi thao tác chỉnh sửa điểm, khóa sổ, phê duyệt đơn nghỉ, xuất Excel danh sách học sinh đều được ghi vết vào bảng `audit_logs`.

---

## 📚 Tài liệu & Lộ trình

### Tài liệu kỹ thuật trong `docs/`
- [00-PRD-TONG-QUAN.md](docs/00-PRD-TONG-QUAN.md) — Tài liệu yêu cầu sản phẩm (PRD)
- [01-THIET-KE-CO-SO-DU-LIEU.md](docs/01-THIET-KE-CO-SO-DU-LIEU.md) — Thiết kế CSDL 19 bảng Multi-tenant
- [02-KIEN-TRUC-HE-THONG.md](docs/02-KIEN-TRUC-HE-THONG.md) — Kiến trúc Monorepo, Realtime & Queue
- [03-PHAN-QUYEN-VA-BAO-MAT.md](docs/03-PHAN-QUYEN-VA-BAO-MAT.md) — Ma trận phân quyền RBAC/ABAC & Nghị định 13/2023
- [04-SECURITY-AUDIT-REPORT.md](docs/04-SECURITY-AUDIT-REPORT.md) — Báo cáo Kiểm toán Bảo mật & Cách ly Đa trường (Sprint 15)
- [05-PRODUCTION-PILOT-DEPLOYMENT.md](docs/05-PRODUCTION-PILOT-DEPLOYMENT.md) — Hướng dẫn Đóng gói Docker Production & Chạy thử Pilot (Sprint 16)
- [ROADMAP.md](docs/ROADMAP.md) & [PROJECT_STATUS.md](PROJECT_STATUS.md) — Lộ trình 16 Sprint & Trạng thái hiện tại

### Tiến độ hiện tại
- [x] **Giai đoạn 0 – 1 (Sprint 1–4)**: Hạ tầng Docker, CSDL 22 bảng Multi-tenant, Auth đa trường, Quản trị Khối/Lớp/GV/HS, Import/Export Excel BullMQ.
- [x] **Giai đoạn 2 (Sprint 5–8)**: Điểm danh 1-chạm Realtime, Đơn xin nghỉ học, Sổ điểm điện tử Zero-Lag, Khóa sổ & Audit Trail.
- [x] **Giai đoạn 3 (Sprint 9–11)**: Hộp thư thông báo phân cấp, Bảng tin trường học, Thời khóa biểu, Chat Realtime & đủ 4 cổng Web.
- [x] **Giai đoạn 4 (Sprint 12–14)**: Mobile App Flutter hoàn chỉnh (Layered Architecture, `go_router`, 8 màn hình Native, Push Notifications FCM & Offline Cache `shared_preferences`).
- [x] **Giai đoạn 5 (Sprint 15–16)**: Security Audit, Multi-Tenant Isolation Tests, Playwright E2E Suite, Đóng gói Docker Production (Nginx Reverse Proxy + WebSocket) & Tài liệu triển khai Pilot (**Hoàn thành 16/16 Sprint ✅**).

---

<div align="center">
  <sub>Phát triển bởi <b>KienTrungZir</b> — Đồ án Chuyên ngành (DACN) · Classo Education Platform</sub>
</div>
