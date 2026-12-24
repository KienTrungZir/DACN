# CHƯƠNG 2: CƠ SỞ LÝ THUYẾT

## 2.1 Kiến trúc đa trường (Multi-Tenant Architecture) và Bảo vệ dữ liệu trẻ em

### 2.1.1 Mô hình Discriminator Column (`school_id`) và Kiểm soát truy cập RBAC/ABAC

Kiến trúc đa đối tượng thuê (Multi-tenant Architecture) là mô hình phần mềm cho phép một phiên bản ứng dụng duy nhất phục vụ đồng thời nhiều tổ chức (trong đề tài này là nhiều trường học khác nhau) trong khi vẫn đảm bảo sự cách ly dữ liệu tuyệt đối giữa các đơn vị. Trong ba chiến lược phổ biến của kiến trúc đa trường (cơ sở dữ liệu tách biệt, lược đồ tách biệt và dùng chung bảng có cột phân tách), hệ thống Classo lựa chọn chiến lược **dùng chung lược đồ kèm cột phân tách (Shared Schema with Discriminator Column)** với khóa ngoại `school_id` (kiểu `UUID`, tham chiếu đến bảng `schools`) xuất hiện ở toàn bộ các bảng nghiệp vụ cốt lõi và vệ tinh. Cách tiếp cận này tối ưu chi phí vận hành hạ tầng, đơn giản hóa việc di trú lược đồ (Migration) trên toàn hệ thống, đồng thời vẫn đảm bảo hiệu năng truy vấn cao nhờ đánh chỉ mục (`@@index([schoolId])`).

Để kiểm soát quyền truy cập chặt chẽ trên nền tảng đa trường, Classo kết hợp đồng thời hai mô hình:

- **Kiểm soát truy cập theo vai trò (Role-Based Access Control – RBAC):** Mọi tài khoản sau khi đăng nhập thành công sẽ nhận mã thông báo JWT (JSON Web Token) chứa bộ ba thông tin định danh `{sub: userId, schoolId, role}`. Ở tầng dịch vụ hậu đài, `JwtAuthGuard` và `RolesGuard` (`Classo-Backend/src/common/guards/`) phối hợp với bộ trang trí `@Roles(...)` kiểm tra quyền hợp lệ của người dùng trước khi yêu cầu đi vào tầng xử lý nghiệp vụ.
- **Kiểm soát truy cập theo thuộc tính và quan hệ (Attribute-Based Access Control – ABAC):** Trong môi trường giáo dục, phân quyền chỉ theo vai trò là chưa đủ. Ví dụ, hai phụ huynh cùng có vai trò `PARENT` nhưng chỉ được phép truy xuất dữ liệu của đúng con em mình thông qua bảng liên kết `parent_student_relations`; giáo viên bộ môn (`TEACHER`) chỉ được phép nhập điểm cho lớp và môn học có trong ma trận `teacher_assignments`; các phòng trò chuyện 1-1 (`dm:<userA>_<userB>`) chỉ cho phép đúng hai chủ thể tham gia truy cập.

### 2.1.2 Tuân thủ Nghị định 13/2023/NĐ-CP, Nhật ký kiểm toán và Bảo mật HTTP

Theo Nghị định số 13/2023/NĐ-CP của Chính phủ về bảo vệ dữ liệu cá nhân [1], thông tin của học sinh (họ tên, ngày sinh, địa chỉ, hình ảnh, điểm số, thông tin liên hệ gia đình) thuộc nhóm dữ liệu nhạy cảm cần được bảo vệ đặc biệt. Trong mã nguồn Classo, yêu cầu này được hiện thực hóa qua bốn lớp kỹ thuật:

1. **Mã hóa mật khẩu an toàn:** Sử dụng thuật toán **Argon2** (`argon2`) thay cho các hàm băm yếu, giúp chống lại tấn công vét cạn phần cứng (GPU/ASIC).
2. **Nhật ký kiểm toán (Audit Trail):** Mọi thao tác nhạy cảm gồm sửa điểm đã lưu (`UPDATE_GRADE`, bắt buộc truyền kèm lý do chỉnh sửa), khóa/mở khóa sổ điểm (`LOCK_GRADEBOOK`/`UNLOCK_GRADEBOOK`), phê duyệt/từ chối đơn xin nghỉ học (`APPROVE_LEAVE`/`REJECT_LEAVE`), xuất/nhập danh sách học sinh Excel (`EXPORT_STUDENTS`/`IMPORT_STUDENTS`), xóa hồ sơ học sinh (`DELETE_STUDENT`), gửi thông báo toàn trường và truy vấn AI RAG (`ASK_RAG`) đều được ghi nhận vào bảng `audit_logs` thông qua `AuditService` (`src/modules/audit/audit.service.ts`) với đầy đủ định danh người thực hiện, trường học, giá trị cũ – mới và mốc thời gian.
3. **Gia cố tiêu đề bảo mật HTTP (HTTP Security Headers):** Tắt tiêu đề `X-Powered-By` và cấu hình đồng bộ các tiêu đề `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` và `Cross-Origin-Opener-Policy: same-origin` tại cả `Classo-Backend/src/main.ts`, `Classo-Frontend/next.config.mjs` và Nginx Reverse Proxy.
4. **Giới hạn tần suất yêu cầu (Rate Limiting):** Cài đặt `RateLimitGuard` (`src/common/guards/rate-limit.guard.ts`) quản lý cửa sổ giới hạn theo khóa kết hợp `IP + Method + Route` (mặc định 200 yêu cầu/phút/IP trên toàn cục và giới hạn chặt 15 yêu cầu/phút/IP cho điểm cuối đăng nhập `POST /api/v1/auth/login`), tự động trả về mã HTTP `429 Too Many Requests` cùng các tiêu đề `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` để chống tấn công dò mật khẩu (Brute-force).

## 2.2 Kiến trúc Monorepo và Thiết kế RESTful API với NestJS & Prisma ORM

### 2.2.1 Kiến trúc phân tách theo Module trong NestJS

Classo được tổ chức theo mô hình kho mã nguồn hợp nhất (**Monorepo**) quản lý bởi `pnpm workspace`, cho phép phát triển đồng bộ dịch vụ hậu đài (`Classo-Backend`), giao diện Web (`Classo-Frontend`), ứng dụng di động (`Classo-Mobile`) và hạ tầng (`Classo-Infra`) trong cùng một kho lưu trữ.

Tại tầng máy chủ, **NestJS** [3] áp dụng kiến trúc phân tách theo module nghiệp vụ (Modular Architecture) kết hợp cơ chế tiêm phụ thuộc (Dependency Injection – DI). Mỗi phân hệ (`auth`, `academic`, `students`, `attendance`, `leave-requests`, `grades`, `learning`, `timetable`, `notifications`, `feed`, `chat`, `realtime`, `audit`, `rag`, `health`) được đóng gói thành một module độc lập gồm ba lớp trách nhiệm rõ ràng:

- **Controller:** Tiếp nhận yêu cầu HTTP RESTful (theo tiền tố toàn cục `/api/v1`), xác thực đối tượng truyền tải dữ liệu (Data Transfer Object – DTO) thông qua `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) kết hợp `class-validator`, và gắn tài liệu OpenAPI (Swagger).
- **Service:** Xử lý toàn bộ quy tắc nghiệp vụ, kiểm tra quyền truy cập ABAC, tính toán điểm số và nhận xét theo Thông tư 27/2020/TT-BGDĐT [2] (hỗ trợ điểm nguyên KTĐK và đánh giá 5 phẩm chất, 3 năng lực Tiểu học), kiểm soát khung giờ camera, đối soát giao dịch VietQR idempotent và điều phối giao dịch dữ liệu.
- **Data Access (`PrismaService`):** Thực thi truy vấn an toàn kiểu xuống PostgreSQL.

### 2.2.2 Ánh xạ đối tượng – quan hệ với Prisma ORM và Nguyên tắc Mỏ neo

**Prisma ORM** [5] định nghĩa toàn bộ cấu trúc dữ liệu trong tệp khai báo tập trung `prisma/schema.prisma`, sau đó sinh ra `PrismaClient` khớp tuyệt đối với kiểu dữ liệu TypeScript. Điều này loại bỏ hầu hết lỗi sai tên cột lúc chạy và ngăn chặn lỗ hổng tiêm mã SQL (SQL Injection) nhờ truy vấn tham số hóa.

Để đảm bảo khả năng mở rộng hệ thống lâu dài mà không làm mất dữ liệu cũ, em áp dụng **Nguyên tắc Mỏ neo (Core Anchor Architecture)**: 06 bảng cốt lõi (`schools`, `users`, `students`, `teachers`, `classes`, `academic_years`) giữ cấu trúc ổn định; mọi phân hệ mở rộng sau này (như `homeworks`, `exam_schedules`, `device_tokens`, `rag_documents`, `document_chunks`, `classroom_cameras`, `camera_alert_events`, `consent_forms`, `tuition_invoices`, `medication_requests`, `meal_cut_requests`, `student_dietary_profiles`) đều được thiết kế dạng bảng vệ tinh có khóa ngoại trỏ về các bảng mỏ neo và bắt buộc kèm `school_id`. Đồng thời, các cấu hình động theo từng trường như danh sách học kỳ đã khóa sổ (`lockedSemesters`) và lưới thời khóa biểu tuần (`timetables`) được lưu trong trường bán cấu trúc `settings` kiểu `JSONB` của bảng `schools`.

## 2.3 Xử lý bất đồng bộ (Message Queue) và Giao tiếp thời gian thực (WebSockets)

### 2.3.1 Hàng đợi tác vụ nền Redis và BullMQ

Trong một hệ thống quản lý trường học, có nhiều tác vụ tiêu tốn thời gian xử lý mà nếu chạy đồng bộ trong vòng đời yêu cầu HTTP sẽ gây nghẽn máy chủ hoặc quá thời gian chờ (Timeout). Classo áp dụng kiến trúc hàng đợi thông điệp (Message Queue) sử dụng **BullMQ** chạy trên nền **Redis 7** [9] cho bốn luồng nghiệp vụ nặng:

- **Nhập học sinh hàng loạt (`students-import`):** Khi tệp Excel vượt quá 100 dòng, `StudentsExcelService` đẩy tác vụ vào hàng đợi `StudentsImportProcessor` để xử lý theo lô, cho phép giao diện Web theo dõi trạng thái tiến trình qua `GET /api/v1/students/import/jobs/:jobId`.
- **Cảnh báo điểm danh (`attendance-alert`):** Khi giáo viên lưu bảng điểm danh có học sinh vắng mặt hoặc đi muộn, `AttendanceAlertProcessor` xử lý nền việc tạo bản ghi thông báo và kích hoạt cảnh báo tới phụ huynh tương ứng.
- **Phân phối thông báo diện rộng (`notification-dispatch`):** `NotificationsProcessor` thực hiện phân phát (Fan-out) thông báo cấp toàn trường, cấp khối hoặc cấp lớp tới cả kênh WebSocket và kênh thông báo đẩy FCM (`dispatchPushNotifications`).
- **Nạp và nhúng tài liệu RAG (`rag-ingestion`):** `RagIngestionProcessor` tách đoạn tài liệu, gọi API tạo vector 768 chiều và ghi vào bảng `document_chunks` mà không làm chậm giao diện quản trị.

### 2.3.2 Giao tiếp thời gian thực với Socket.io Gateway

Khác với giao thức HTTP hoạt động theo mô hình hỏi – đáp một chiều, **WebSocket** thiết lập kết nối song công toàn phần (Full-duplex) bền vững qua một kết nối TCP duy nhất. Classo sử dụng **Socket.io** [8] thông qua `RealtimeGateway` (`src/modules/realtime/realtime.gateway.ts`) trên không gian tên `/realtime`.

Ngay tại pha bắt tay kết nối (`handleConnection`), máy chủ xác thực JWT từ `handshake.auth.token` hoặc tiêu đề `Authorization`; kết nối không hợp lệ lập tức bị ngắt. Các kết nối hợp lệ được tự động đưa vào các phòng (Room) cô lập theo phạm vi đa trường:

- `school:{schoolId}`: nhận thông báo toàn trường và bài đăng mới trên bảng tin (`feed:new`).
- `user:{userId}`: nhận cảnh báo điểm danh cá nhân (`attendance:alert`), cập nhật đơn nghỉ học (`leave:submitted`, `leave:reviewed`) và thông báo riêng (`notification:new`).
- `school:{schoolId}:class:{classId}` và phòng trò chuyện `chat:{roomKey}`: truyền tải tin nhắn thời gian thực (`chat:message`) và trạng thái đang nhập (`chat:typing`).

```mermaid
flowchart LR
    subgraph Clients["Tầng Giao diện (Multi-Platform)"]
        Web["Classo-Frontend\n(Next.js 14 App Router)"]
        Mob["Classo-Mobile\n(Flutter + Offline Cache)"]
    end

    subgraph Edge["Cổng biên (Edge)"]
        Nginx["Nginx Reverse Proxy\n(/api/ & /socket.io/)"]
    end

    subgraph Backend["Classo-Backend (NestJS 10)"]
        Guards["Security Layer\n(RateLimit + JWT + RBAC/ABAC)"]
        Modules["15 Business Modules\n(Academic, Grades, Attendance, Chat...)"]
        WS["RealtimeGateway\n(Socket.io /realtime)"]
        RAG["RagModule\n(Pre-Filter + PII Masking + Tools)"]
    end

    subgraph Data["Tầng Lưu trữ & Hàng đợi"]
        PG[("PostgreSQL 16 + pgvector\n34 bảng Multi-tenant (school_id)")]
        Redis[("Redis 7 + BullMQ\n4 Hàng đợi nền")]
    end

    subgraph Ext["Dịch vụ bên ngoài"]
        Gemini["Google Gemini API\n(Embedding 768d & 2.5 Flash)"]
        FCM["Firebase Cloud Messaging\n(Push Notification)"]
    end

    Web --> Nginx
    Mob --> Nginx
    Nginx --> Guards
    Nginx -.->|WebSocket| WS
    Guards --> Modules
    Guards --> RAG
    Modules --> PG
    Modules --> Redis
    Modules --> WS
    Redis --> FCM
    RAG --> PG
    RAG -->|Prompt đã che PII| Gemini
```

*Hình 2.1: Kiến trúc tổng thể hệ thống Classo và luồng xử lý Multi-Tenant – Realtime – AI RAG.*

## 2.4 Kiến trúc Giao diện Web (Next.js App Router) và Ứng dụng di động (Flutter)

### 2.4.1 Next.js App Router và Trải nghiệm nhập liệu tốc độ cao (Zero-Lag UX)

**Next.js 14 App Router** [4] tổ chức cây định tuyến dựa trên cấu trúc thư mục (`src/app/`), hỗ trợ bố cục lồng nhau (`layout.tsx`) riêng biệt cho từng cổng người dùng (`/admin/layout.tsx`, `/teacher/layout.tsx`). Em kết hợp **TanStack Query** để đồng bộ và lưu đệm trạng thái dữ liệu từ máy chủ, **TanStack Table** để hiển thị bảng danh sách giáo viên, học sinh và nhật ký kiểm toán có lọc/tìm kiếm nhanh, cùng thiết kế giao diện sổ điểm điện tử tại `/teacher/grades` cho phép giáo viên di chuyển giữa các ô điểm bằng phím mũi tên (`↑ ↓ ← →`) và phím `Enter` như bảng tính Excel, tự động kiểm tra miền giá trị `0–10` và tính toán điểm trung bình tức thì phía trình duyệt trước khi gửi lưu hàng loạt.

### 2.4.2 Kiến trúc phân tầng Flutter, Định tuyến khai báo và Lưu đệm ngoại tuyến

Ứng dụng di động `Classo-Mobile` được tổ chức theo kiến trúc phân tầng chuẩn của Flutter [7] gồm ba tầng tách biệt:

- **Domain Layer (`lib/domain/models/`):** Định nghĩa các mô hình dữ liệu bất biến (`AuthSession`, `UserProfile`, `SubjectGrade`, `TimetableSlot`, `AppNotification`, `LeaveRequestItem`, `FeedPostItem`, `ChatMessageItem`).
- **Data Layer (`lib/data/services/`, `lib/data/repositories/`):** Tách bạch tầng giao tiếp mạng (`ClassoApiClient`), tầng lưu đệm bền vững (`OfflineCacheService` dùng `shared_preferences`), tầng thông báo đẩy (`PushNotificationService`) và tầng kho lưu trữ dữ liệu (`AuthRepository`, `PortalRepository`). Khi thiết bị mất kết nối mạng, `PortalRepository` tự động trả về dữ liệu thời khóa biểu, bảng điểm và thông báo đã lưu đệm gần nhất kèm mốc thời gian đồng bộ.
- **UI Layer (`lib/ui/core/`, `lib/ui/features/`):** Sử dụng `go_router` với cơ chế kiểm tra chuyển hướng xác thực (Auth Redirect) và `StatefulShellRoute.indexedStack` giữ nguyên trạng thái 04 thanh điều hướng dưới cùng theo đúng vai trò người dùng đang đăng nhập.

## 2.5 Kỹ thuật Retrieval-Augmented Generation (RAG), Hybrid Search và Bảo mật PII

### 2.5.1 Cơ chế RAG kết hợp Tìm kiếm lai có Tiền lọc quyền truy cập (Pre-Filtered Hybrid Search)

Kỹ thuật **Tăng cường truy xuất tạo sinh (Retrieval-Augmented Generation – RAG)** [10] khắc phục hai điểm yếu cố hữu của mô hình ngôn ngữ lớn là kiến thức bị đóng băng theo thời điểm huấn luyện và hiện tượng suy diễn sai lệch (Hallucination), bằng cách truy xuất các đoạn văn bản liên quan trực tiếp từ kho tri thức nội bộ để làm ngữ cảnh sinh câu trả lời.

Trong phân hệ `RagModule` của Classo, văn bản quy chế trường học (tải lên dưới dạng `.txt` hoặc giải nén từ `word/document.xml` của tệp `.docx`) được `RagChunkerService` cắt đoạn theo cấu trúc đề mục tiếng Việt (*Chương, Điều, Mục*), sau đó `RagEmbeddingService` chuyển đổi thành vector 768 chiều và lưu vào bảng `document_chunks` trên PostgreSQL tích hợp `pgvector` [6].

Điểm cốt lõi về bảo mật của hệ thống là cơ chế **Tiền lọc phân quyền trong SQL (Pre-Filtering)** tại `RagRetrievalService` (`src/modules/rag/rag-retrieval.service.ts`): trước khi tính khoảng cách vector, câu truy vấn SQL bắt buộc lọc tập ứng viên theo `c.school_id = $1`, `d.status = 'READY'` và điều kiện phạm vi `audience` (`ALL_SCHOOL`, `GRADE`, `CLASS`, `STUDENT`, `USER`) được giải mã từ JWT của người dùng đang hỏi. Nhờ vậy, tài liệu nội bộ của lớp khác, học sinh khác hoặc trường khác hoàn toàn không thể lọt vào tập ngữ cảnh.

Trên tập ứng viên đã tiền lọc, hệ thống thực hiện **Tìm kiếm lai (Hybrid Search)** kết hợp độ tương đồng ngữ nghĩa vector (Cosine Similarity qua toán tử `<=>` của `pgvector`) và tìm kiếm toàn văn PostgreSQL (`ts_rank_cd` trên `to_tsvector('simple', ...)`), tương đồng về mục tiêu dung hòa ngữ nghĩa và từ khóa chính xác với các phương pháp hợp nhất xếp hạng như Reciprocal Rank Fusion (RRF) [11]. Cụ thể, điểm xếp hạng lai được cài đặt trực tiếp trong mã nguồn theo công thức tuyến tính có trọng số:

$$\text{vectorScore} = \max\bigl(0,\; 1 - (\mathbf{e}_c \Leftrightarrow \mathbf{e}_q)\bigr)$$

$$\text{hybridScore} = 0{,}68 \times \text{vectorScore} + 0{,}32 \times \min\bigl(1{,}0,\; 4{,}0 \times \text{ftsScore}\bigr)$$

Trong đó $\mathbf{e}_c$ là vector 768 chiều của đoạn tài liệu, $\mathbf{e}_q$ là vector câu hỏi, và $\text{ftsScore}$ là điểm xếp hạng mật độ phủ từ khóa (`ts_rank_cd`). Trọng số `0,68` ưu tiên sự tương đồng ngữ nghĩa cho câu hỏi diễn đạt tự nhiên, trong khi trọng số `0,32` bảo toàn độ chính xác cho các từ khóa đặc thù (mã lớp, tên môn học, số điều khoản).

### 2.5.2 Che giấu dữ liệu định danh cá nhân (PII Masking) và Gọi công cụ theo vai trò

Để đáp ứng Nghị định 13/2023/NĐ-CP [1] khi kết nối mô hình Gemini 2.5 Flash bên ngoài [12], mọi câu hỏi và ngữ cảnh đều đi qua `PiiMaskerService` (`src/modules/rag/pii-masker.service.ts`) trước khi rời khỏi máy chủ Classo:

- Tên học sinh, phụ huynh hoặc giáo viên trong phạm vi truy cập được thay bằng mã ẩn danh có thể khôi phục (`[HS_1]`, `[PH_1]`, `[GV_1]`).
- Số Căn cước công dân 12 chữ số (`[CCCD_n]`), số điện thoại di động Việt Nam (`[SDT_n]`) và địa chỉ thư điện tử (`[EMAIL_n]`) được che giấu một chiều và **không** giải mã ngược.
- Sau khi nhận phản hồi kèm trích dẫn `[1], [2]` từ mô hình LLM, phương thức `unmask()` chỉ khôi phục lại tên hiển thị an toàn cho đúng chủ thể có quyền.

Bên cạnh kho văn bản phi cấu trúc, `RagToolsService` cài đặt cơ chế **Gọi công cụ theo phạm vi vai trò (Role-Scoped Tool Calling)**: thay vì cho AI tự sinh câu lệnh SQL có nguy cơ vượt quyền, hệ thống chỉ cho phép định tuyến tới 11 công cụ định sẵn gọi trực tiếp vào các NestJS Service hiện có (như `getChildGrades`, `getChildAttendance` cho Phụ huynh; `getMyGrades`, `getMyTimetable`, `getLearningHomeworkAndExams` cho Học sinh; `getTeacherLeaveInbox` cho Giáo viên; `getSchoolDashboardOverview`, `getSchoolGradeAnalytics`, `queryAuditLogs` cho Ban Giám Hiệu), đảm bảo mọi dữ liệu có cấu trúc trả về đều đi qua cùng một hàng rào phân quyền JWT như API gốc.
