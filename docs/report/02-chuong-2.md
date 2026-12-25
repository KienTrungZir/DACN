# CHƯƠNG 2. CƠ SỞ LÝ THUYẾT

## 2.1 Kiến trúc đa trường (Multi-Tenant Architecture) và Bảo vệ dữ liệu trẻ em

### 2.1.1 Mô hình Discriminator Column (`school_id`) và Kiểm soát truy cập RBAC/ABAC

Kiến trúc đa đối tượng thuê (Multi-tenant Architecture) là mô hình phần mềm cho phép một phiên bản ứng dụng duy nhất phục vụ đồng thời nhiều tổ chức (trong đề tài này là nhiều trường học độc lập) trong khi vẫn đảm bảo sự cách ly dữ liệu tuyệt đối giữa các đơn vị. Trong ba chiến lược phổ biến của kiến trúc đa trường (cơ sở dữ liệu tách biệt, lược đồ tách biệt và dùng chung bảng có cột phân tách), hệ thống Classo lựa chọn chiến lược **dùng chung lược đồ kèm cột phân tách (Shared Schema with Discriminator Column)** với khóa ngoại `school_id` (kiểu `UUID`, tham chiếu đến bảng `schools`) xuất hiện ở toàn bộ các bảng nghiệp vụ cốt lõi và vệ tinh. Cách tiếp cận này tối ưu chi phí vận hành hạ tầng, đơn giản hóa việc di trú lược đồ (Migration) trên toàn hệ thống, đồng thời duy trì hiệu năng truy vấn cao nhờ đánh chỉ mục tổng hợp bắt đầu bằng `school_id` (`@@index([schoolId])`).

Để kiểm soát quyền truy cập chặt chẽ trên nền tảng đa trường, Classo kết hợp đồng thời hai mô hình phân quyền:

- **Kiểm soát truy cập theo vai trò (Role-Based Access Control – RBAC):** Mọi tài khoản sau khi đăng nhập thành công sẽ nhận mã thông báo JWT (JSON Web Token) chứa bộ ba thông tin định danh `{sub: userId, schoolId, role}`. Ở tầng dịch vụ hậu đài, `JwtAuthGuard` và `RolesGuard` (`Classo-Backend/src/common/guards/`) phối hợp với bộ trang trí `@Roles(...)` kiểm tra vai trò hợp lệ trong 06 vai trò (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `TEACHER`, `SCHOOL_NURSE`, `PARENT`, `STUDENT`) trước khi yêu cầu đi vào tầng xử lý nghiệp vụ.
- **Kiểm soát truy cập theo thuộc tính và quan hệ (Attribute-Based Access Control – ABAC):** Trong môi trường trường học, phân quyền chỉ theo vai trò là chưa đủ. Hai phụ huynh cùng mang vai trò `PARENT` chỉ được phép truy xuất dữ liệu học tập, đơn nghỉ, hóa đơn, phiếu thuốc và camera lớp của đúng con em mình thông qua bảng liên kết `parent_student_relations`; giáo viên bộ môn (`TEACHER`) chỉ được nhập điểm cho lớp và môn học có trong ma trận `teacher_assignments`; cán bộ Y tế trường học (`SCHOOL_NURSE`) có thẩm quyền duyệt phiếu thuốc và ghi nhật ký uống thuốc trong đúng trường của mình; phòng trò chuyện 1-1 (`dm:<userA>_<userB>`) chỉ cho phép đúng hai chủ thể tham gia truy cập.

### 2.1.2 Tuân thủ Nghị định 13/2023/NĐ-CP, Nhật ký kiểm toán và Bảo mật HTTP

Theo Nghị định số 13/2023/NĐ-CP của Chính phủ về bảo vệ dữ liệu cá nhân [3], thông tin của học sinh tiểu học (họ tên, ngày sinh, địa chỉ, hình ảnh khuôn mặt, điểm số, tình trạng sức khỏe – dị ứng và thông tin liên hệ gia đình) thuộc nhóm dữ liệu cá nhân nhạy cảm cần bảo vệ đặc biệt. Trong mã nguồn Classo, yêu cầu này được hiện thực hóa qua năm lớp kỹ thuật đồng bộ:

1. **Mã hóa mật khẩu bằng Argon2:** Toàn bộ mật khẩu tài khoản được băm bằng thuật toán `argon2`, chống lại các cuộc tấn công vét cạn bằng phần cứng chuyên dụng (GPU/ASIC).
2. **Nhật ký kiểm toán (Audit Trail):** Mọi thao tác nhạy cảm gồm sửa điểm đã lưu (`UPDATE_GRADE`, bắt buộc truyền lý do chỉnh sửa), khóa/mở khóa sổ điểm (`LOCK_GRADEBOOK`/`UNLOCK_GRADEBOOK`), phê duyệt/từ chối đơn xin nghỉ học (`APPROVE_LEAVE`/`REJECT_LEAVE`), xuất/nhập danh sách học sinh Excel (`EXPORT_STUDENTS`/`IMPORT_STUDENTS`), ký phiếu đồng ý điện tử, đối soát học phí, duyệt phiếu dặn thuốc, truy cập luồng camera/xử lý cảnh báo AI (`CAMERA_VIEW`, `CAMERA_AI_ALERT`) và truy vấn AI RAG (`ASK_RAG`) đều được ghi nhận không thể phủ nhận vào bảng `audit_logs` thông qua `AuditService`.
3. **Gia cố tiêu đề bảo mật HTTP (HTTP Security Headers):** Tắt tiêu đề `X-Powered-By` và cấu hình đồng bộ các tiêu đề `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` và `Cross-Origin-Opener-Policy: same-origin` tại cả Backend, Frontend và Nginx Reverse Proxy.
4. **Giới hạn tần suất yêu cầu (Rate Limiting):** Cài đặt `RateLimitGuard` quản lý cửa sổ giới hạn theo khóa kết hợp `IP + Method + Route` (mặc định 200 yêu cầu/phút/IP toàn cục và giới hạn chặt 15 yêu cầu/phút/IP cho điểm cuối đăng nhập `POST /api/v1/auth/login`), tự động trả về mã HTTP `429 Too Many Requests` để ngăn tấn công dò mật khẩu.
5. **Ẩn danh dữ liệu trước khi gửi AI ngoài biên và làm mờ mặt trên Camera:** Áp dụng bộ che giấu PII trước khi gửi truy vấn tới Google Gemini API [5] và làm mờ khuôn mặt trẻ em bằng 5 khớp đầu trên toàn bộ ảnh/clip cảnh báo của `Classo-Vision`.

## 2.2 Kiến trúc Monorepo và Thiết kế RESTful API với NestJS & Prisma ORM

### 2.2.1 Kiến trúc phân tách theo Module trong NestJS

Classo được tổ chức theo mô hình kho mã nguồn hợp nhất (**Monorepo**) quản lý bởi `pnpm workspace`, cho phép phát triển đồng bộ dịch vụ hậu đài (`Classo-Backend`), giao diện Web (`Classo-Frontend`), ứng dụng di động (`Classo-Mobile`), dịch vụ thị giác máy tính (`Classo-Vision`) và hạ tầng triển khai (`Classo-Infra`) trong cùng một kho lưu trữ thống nhất.

Tại tầng máy chủ, **NestJS 10** [8] áp dụng kiến trúc phân tách theo module nghiệp vụ (Modular Architecture) kết hợp cơ chế tiêm phụ thuộc (Dependency Injection – DI). Toàn bộ **21 module nghiệp vụ** (`auth`, `schools`, `academic`, `students`, `attendance`, `leave-requests`, `grades`, `learning`, `timetable`, `notifications`, `feed`, `chat`, `realtime`, `audit`, `rag`, `cameras`, `consents`, `tuition`, `medications`, `parent-portal`, `meals`, cùng `health`) đều được đóng gói độc lập gồm ba lớp trách nhiệm rõ ràng:

- **Controller:** Tiếp nhận yêu cầu HTTP RESTful dưới tiền tố toàn cục `/api/v1`, xác thực đối tượng truyền tải dữ liệu (DTO) thông qua `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) kết hợp `class-validator`, và gắn tài liệu OpenAPI (Swagger).
- **Service:** Thực thi quy tắc nghiệp vụ, kiểm tra quyền truy cập ABAC, tính toán đánh giá và nhận xét Tiểu học theo Thông tư 27/2020/TT-BGDĐT [2], kiểm tra hạn cắt cơm trước 08:00, kiểm soát khung giờ xem camera cho phụ huynh (tự ẩn giờ ngủ trưa) và đảm bảo tính lũy đẳng (Idempotency) khi tiếp nhận webhook thanh toán VietQR.
- **Data Access (`PrismaService`):** Thực thi truy vấn an toàn kiểu dữ liệu xuống PostgreSQL 16.

### 2.2.2 Ánh xạ đối tượng – quan hệ với Prisma ORM và Nguyên tắc Mỏ neo

**Prisma ORM** [10] định nghĩa toàn bộ cấu trúc dữ liệu trong tệp khai báo tập trung `prisma/schema.prisma`, sau đó sinh ra `PrismaClient` khớp tuyệt đối với kiểu dữ liệu TypeScript. Cơ chế truy vấn tham số hóa mặc định giúp ngăn chặn triệt để lỗ hổng tiêm mã SQL (SQL Injection) và phát hiện sớm sai lệch trường dữ liệu ngay lúc biên dịch.

Để đảm bảo khả năng mở rộng lâu dài mà không làm gián đoạn hay mất mát dữ liệu cũ (Zero-Downtime Schema Evolution), hệ thống tuân thủ nghiêm ngặt **Nguyên tắc Mỏ neo (Core Anchor Architecture)**:

- **06 bảng Mỏ neo bất biến:** `schools`, `users`, `students`, `teachers`, `classes`, `academic_years` đóng vai trò trục định danh trung tâm, giữ cấu trúc ổn định xuyên suốt vòng đời hệ thống.
- **28 bảng Vệ tinh mở rộng độc lập:** Mọi phân hệ phát triển bổ sung về sau (từ `homeworks`, `exam_schedules`, `rag_documents`, `document_chunks` đến `classroom_cameras`, `camera_alert_events`, `notification_acknowledgements`, `consent_forms`, `consent_responses`, `tuition_invoices`, `tuition_payments`, `medication_requests`, `medication_logs`, `meal_cut_requests`, `student_dietary_profiles`) đều được tạo mới dưới dạng bảng vệ tinh gắn khóa ngoại trỏ về các bảng mỏ neo và bắt buộc có cột `school_id` kèm chỉ mục.
- **Cột cấu hình bán cấu trúc `JSONB`:** Các tham số tùy biến theo từng trường như học kỳ đã khóa sổ (`lockedSemesters`), lưới thời khóa biểu tuần (`timetables`) và ngưỡng động học từng camera (`ai_config`) được lưu trực tiếp trong kiểu `JSONB` của PostgreSQL [9] để tránh sửa đổi cấu trúc bảng liên tục.

## 2.3 Xử lý bất đồng bộ (Message Queue) và Giao tiếp thời gian thực (WebSockets)

### 2.3.1 Hàng đợi tác vụ nền Redis và BullMQ

Trong hệ thống quản lý trường học, nhiều tác vụ tiêu tốn tài nguyên CPU/I/O nếu chạy đồng bộ trong chu kỳ yêu cầu HTTP sẽ gây nghẽn máy chủ hoặc quá thời gian chờ. Classo áp dụng kiến trúc hàng đợi thông điệp sử dụng **BullMQ** chạy trên **Redis 7** [12] (bật lưu bền vững AOF) cho bốn luồng nghiệp vụ nền:

- **Nhập học sinh hàng loạt (`students-import`):** Khi tệp Excel vượt quá 100 dòng, `StudentsExcelService` đẩy tác vụ vào `StudentsImportProcessor` để xử lý theo lô và trả mã tiến trình cho giao diện Web theo dõi trạng thái qua `GET /api/v1/students/import/jobs/:jobId`.
- **Cảnh báo điểm danh (`attendance-alert`):** Khi giáo viên lưu bảng điểm danh có học sinh vắng mặt hoặc đi muộn, `AttendanceAlertProcessor` xử lý nền việc tạo bản ghi thông báo và kích hoạt cảnh báo tới phụ huynh tương ứng.
- **Phân phối thông báo diện rộng (`notification-dispatch`):** `NotificationsProcessor` thực hiện phân phát (Fan-out) thông báo cấp toàn trường, cấp khối hoặc cấp lớp tới cả kênh WebSocket và kênh thông báo đẩy FCM (`dispatchPushNotifications`).
- **Nạp và nhúng tài liệu RAG (`rag-ingestion`):** `RagIngestionProcessor` tách đoạn tài liệu tiếng Việt, gọi API tạo vector 768 chiều và ghi vào bảng `document_chunks` mà không làm chậm giao diện quản trị.

### 2.3.2 Giao tiếp thời gian thực với Socket.io Gateway

Khác với giao thức HTTP hoạt động theo cơ chế hỏi – đáp một chiều, **WebSocket** duy trì kết nối song công toàn phần (Full-duplex) trên một kênh TCP duy nhất. Classo sử dụng **Socket.io v4** [11] thông qua `RealtimeGateway` (`src/modules/realtime/realtime.gateway.ts`) trên không gian tên `/realtime`.

Ngay tại pha bắt tay kết nối (`handleConnection`), máy chủ xác thực JWT từ `handshake.auth.token` hoặc tiêu đề `Authorization`; kết nối không hợp lệ lập tức bị ngắt. Các kết nối hợp lệ được phân bổ tự động vào các phòng (Room) cô lập theo phạm vi đa trường:

- `school:{schoolId}`: Nhận thông báo toàn trường, bài đăng bảng tin mới (`feed:new`) và cảnh báo an toàn AI từ hệ thống camera (`camera:alert`).
- `user:{userId}`: Nhận cảnh báo điểm danh cá nhân (`attendance:alert`), cập nhật đơn xin nghỉ học (`leave:submitted`, `leave:reviewed`) và thông báo riêng (`notification:new`).
- `school:{schoolId}:class:{classId}` và `chat:{roomKey}`: Truyền tải tin nhắn thời gian thực (`chat:message`) và trạng thái đang nhập (`chat:typing`).

Kiến trúc tổng thể kết nối các tầng giao diện, cổng biên, dịch vụ hậu đài, hàng đợi nền, cơ sở dữ liệu và dịch vụ AI được trình bày tại **Hình 2.1**.

```mermaid
flowchart LR
    subgraph Clients["Tầng Giao diện (Multi-Platform)"]
        Web["Classo-Frontend\n(Next.js 14 · 38 trang)"]
        Mob["Classo-Mobile\n(Flutter + Offline Cache)"]
    end

    subgraph Edge["Cổng biên & Edge AI"]
        Nginx["Nginx Reverse Proxy\n(/api/ & /socket.io/)"]
        Vision["Classo-Vision AI 2 Tầng\n(YOLO11s-pose + BoT-SORT + VLM)"]
    end

    subgraph Backend["Classo-Backend (NestJS 10)"]
        Guards["Security Layer\n(RateLimit + JWT + RBAC/ABAC)"]
        Modules["21 Business Modules\n(135 REST Endpoints)"]
        WS["RealtimeGateway\n(Socket.io /realtime)"]
        RAG["RagModule\n(Pre-Filter + PII + 14 Tools)"]
    end

    subgraph Data["Lưu trữ & Hàng đợi"]
        PG[("PostgreSQL 16 + pgvector\n34 bảng Multi-tenant")]
        Redis[("Redis 7 + BullMQ\n4 Hàng đợi nền")]
    end

    subgraph Ext["Dịch vụ bên ngoài"]
        Gemini["Google Gemini API\n(Embedding 768d · 3.5 Flash Lite)"]
        FCM["FCM Push & VietQR Webhook"]
    end

    Web --> Nginx
    Mob --> Nginx
    Nginx --> Guards
    Nginx -.->|WebSocket| WS
    Vision -->|X-Vision-Secret| Guards
    Guards --> Modules
    Guards --> RAG
    Modules --> PG
    Modules --> Redis
    Modules --> WS
    Redis --> FCM
    RAG --> PG
    RAG -->|Prompt đã che PII| Gemini
    Vision -->|Contact Sheet đã mờ mặt| Gemini
```

*Hình 2.1: Kiến trúc tổng thể hệ thống Classo Multi-Tenant – Realtime – AI RAG – AI Vision.*

## 2.4 Kiến trúc Giao diện Web (Next.js App Router) và Ứng dụng di động (Flutter)

### 2.4.1 Next.js App Router và Trải nghiệm nhập liệu tốc độ cao (Zero-Lag UX)

**Next.js 14 App Router** [14] tổ chức cây định tuyến dựa trên cấu trúc thư mục (`src/app/`), hỗ trợ bố cục lồng nhau (`layout.tsx`) riêng biệt cho từng cổng người dùng (`/admin/layout.tsx`, `/teacher/layout.tsx`, `/parent/*`, `/student`). Hệ thống kết hợp **TanStack Query** để đồng bộ và lưu đệm dữ liệu từ máy chủ, **TanStack Table** để lọc và tìm kiếm nhanh danh sách giáo viên – học sinh – nhật ký kiểm toán, cùng giao diện sổ điểm điện tử tại `/teacher/grades` cho phép giáo viên di chuyển ô nhập bằng phím mũi tên (`↑ ↓ ← →`) và phím `Enter` như bảng tính Excel, tự kiểm tra miền giá trị `0–10` và tính toán tức thì phía trình duyệt trước khi gửi lưu hàng loạt.

### 2.4.2 Kiến trúc phân tầng Flutter, Định tuyến khai báo và Lưu đệm ngoại tuyến

Ứng dụng di động `Classo-Mobile` được tổ chức theo kiến trúc ba tầng chuẩn của Flutter [6]:

- **Domain Layer (`lib/domain/models/`):** Định nghĩa các mô hình dữ liệu bất biến cho phiên đăng nhập, hồ sơ, điểm số, thời khóa biểu, thông báo, đơn nghỉ học, bảng tin, trò chuyện và các nghiệp vụ bán trú (cắt cơm, phiếu đồng ý, hóa đơn, dặn thuốc).
- **Data Layer (`lib/data/services/`, `lib/data/repositories/`):** Tách bạch tầng giao tiếp mạng (`ClassoApiClient`), tầng lưu đệm bền vững (`OfflineCacheService` dùng `shared_preferences`), tầng thông báo đẩy (`PushNotificationService`) và kho dữ liệu (`AuthRepository`, `PortalRepository`). Khi thiết bị mất kết nối mạng, ứng dụng tự động trả về dữ liệu thời khóa biểu, bảng điểm và thông báo đã lưu đệm gần nhất kèm mốc thời gian đồng bộ.
- **UI Layer (`lib/ui/core/`, `lib/ui/features/`):** Sử dụng `go_router` với cơ chế kiểm tra chuyển hướng xác thực (Auth Redirect) và `StatefulShellRoute.indexedStack` tự động điều chỉnh thanh điều hướng dưới cùng theo đúng vai trò đang đăng nhập.

## 2.5 Kỹ thuật Retrieval-Augmented Generation (RAG), Hybrid Search và Bảo mật PII

### 2.5.1 Cơ chế RAG kết hợp Tìm kiếm lai có Tiền lọc quyền truy cập (Pre-Filtered Hybrid Search)

Kỹ thuật **Tăng cường truy xuất tạo sinh (Retrieval-Augmented Generation – RAG)** [7] khắc phục hai giới hạn cố hữu của mô hình ngôn ngữ lớn là tri thức bị đóng băng theo thời điểm huấn luyện và hiện tượng suy diễn sai lệch (Hallucination), bằng cách truy xuất các đoạn tài liệu nội bộ làm ngữ cảnh ràng buộc câu trả lời.

Trong phân hệ `RagModule` của Classo, văn bản quy chế trường học (tải lên dưới dạng `.txt` hoặc giải nén từ `word/document.xml` của tệp `.docx`) được `RagChunkerService` tách đoạn theo đề mục hành chính tiếng Việt (*Chương, Điều, Mục*), sau đó `RagEmbeddingService` biến đổi thành vector 768 chiều và lưu vào bảng `document_chunks` trên PostgreSQL tích hợp `pgvector` [9].

Điểm cốt lõi về bảo mật của hệ thống là cơ chế **Tiền lọc phân quyền trong SQL (Pre-Filtering)** tại `RagRetrievalService` (`src/modules/rag/rag-retrieval.service.ts`): trước khi tính khoảng cách vector, truy vấn SQL bắt buộc lọc tập ứng viên theo `c.school_id = $1`, `d.status = 'READY'` và điều kiện phạm vi phân tầng `audience` (`ALL_SCHOOL`, `ROLE_ADMIN`, `ROLE_TEACHER`, `ROLE_PARENT`, `ROLE_STUDENT`, `GRADE`, `CLASS`, `STUDENT`, `USER`) trích xuất từ JWT của người hỏi. Nhờ vậy, tài liệu nội bộ của vai trò khác, lớp khác, học sinh khác hoặc trường khác hoàn toàn không thể lọt vào tập ngữ cảnh.

Trên tập ứng viên đã tiền lọc, hệ thống thực hiện **Tìm kiếm lai (Hybrid Search)** kết hợp độ tương đồng ngữ nghĩa vector (Cosine Similarity qua toán tử khoảng cách `<=>` của `pgvector`) và tìm kiếm toàn văn PostgreSQL (`ts_rank_cd` trên `to_tsvector('simple', ...)`), tương đồng về mục tiêu kết hợp ngữ nghĩa và khớp từ khóa chính xác với phương pháp hợp nhất thứ hạng Reciprocal Rank Fusion (RRF) [4]. Điểm tương đồng vector và điểm xếp hạng lai được xác định bởi phương trình (2.1) và (2.2):

$$vectorScore = max(0,\; 1 - d_{cos}(e_c,\; e_q)) \eqno(2.1)$$

$$hybridScore = 0,68 \times vectorScore + 0,32 \times min(1,0,\; 4,0 \times ftsScore) \eqno(2.2)$$

Trong đó: $e_c \in \mathbb{R}^{768}$ là vector nhúng của đoạn tài liệu (không thứ nguyên); $e_q \in \mathbb{R}^{768}$ là vector nhúng của câu hỏi người dùng; $d_{cos}(e_c, e_q) \in [0, 2]$ là khoảng cách Cosine tính bởi toán tử `<=>` trong `pgvector`; $vectorScore \in [0, 1]$ là độ tương đồng ngữ nghĩa; $ftsScore \ge 0$ là điểm mật độ phủ từ khóa (`ts_rank_cd`); và $hybridScore \in [0, 1]$ là điểm tổng hợp xếp hạng cuối cùng. Trọng số `0,68` ưu tiên sự tương đồng ngữ nghĩa cho câu hỏi diễn đạt tự nhiên, trong khi trọng số `0,32` bảo toàn độ chính xác cho các từ khóa đặc thù (mã lớp `1A1`–`5A2`, tên môn học, mốc giờ `08:00`, số điều khoản). Ngoài ra, hệ thống cộng điểm ưu tiên theo vai trò (`roleAffinityBoost`) để các cẩm nang chuyên biệt của đúng vai trò người hỏi luôn đứng đầu kết quả truy xuất.

### 2.5.2 Che giấu dữ liệu định danh cá nhân (PII Masking) và Gọi công cụ theo vai trò

Để đáp ứng Nghị định 13/2023/NĐ-CP [3] khi kết nối mô hình **Gemini 3.5 Flash Lite** bên ngoài [5], toàn bộ câu hỏi và ngữ cảnh đều đi qua `PiiMaskerService` (`src/modules/rag/pii-masker.service.ts`) trước khi rời khỏi máy chủ Classo:

- Họ tên học sinh, phụ huynh và giáo viên trong phạm vi truy cập được thay bằng mã ẩn danh có thể khôi phục (`[HS_1]`, `[PH_1]`, `[GV_1]`).
- Số Căn cước công dân 12 chữ số (`[CCCD_n]`), số điện thoại di động Việt Nam (`[SDT_n]`) và địa chỉ thư điện tử (`[EMAIL_n]`) được che giấu một chiều và tuyệt đối không giải mã ngược.
- Sau khi nhận phản hồi định dạng Markdown kèm mã trích dẫn `[1], [2]` từ LLM, phương thức `unmask()` chỉ khôi phục lại tên hiển thị an toàn cho đúng chủ thể có quyền.

Song song với kho văn bản phi cấu trúc, `RagToolsService` cài đặt cơ chế **Gọi công cụ theo phạm vi vai trò (Role-Scoped Tool Calling)**: thay vì để AI tự sinh câu lệnh SQL tiềm ẩn nguy cơ vượt quyền, hệ thống chỉ định tuyến tới **14 công cụ định sẵn** gọi trực tiếp vào các NestJS Service hiện có (như `getChildGrades`, `getChildAttendance`, `getChildMealsAndConsents`, `getChildTuitionAndMeds` cho Phụ huynh; `getMyGrades`, `getMyTimetable`, `getLearningHomeworkAndExams` cho Học sinh; `getTeacherLeaveInbox`, `getTeacherClassSummary` cho Giáo viên; `getSchoolDashboardOverview`, `getSchoolGradeAnalytics`, `getCameraAlertsSummary`, `queryAuditLogs` cho Ban Giám Hiệu), đảm bảo 100% dữ liệu có cấu trúc đi qua đúng hàng rào kiểm soát phân quyền JWT như API gốc.

## 2.6 Lý thuyết Giám sát An toàn Học đường bằng Thị giác máy tính 2 Tầng

### 2.6.1 Ước lượng tư thế YOLO11-pose, Theo dõi BoT-SORT và Luật động học chuẩn hóa

Trong bối cảnh trường Tiểu học, bài toán phát hiện sớm các tình huống xô xát, đẩy ngã ở sân chơi hoặc lớp học đòi hỏi đồng thời hai yêu cầu khắt khe: độ trễ thấp (chạy liên tục thời gian thực) và tỷ lệ báo nhầm thấp trước các hoạt động vui chơi bình thường của trẻ nhỏ. Dịch vụ `Classo-Vision` triển khai kiến trúc lọc 2 tầng kết hợp ước lượng khung xương và mô hình ngôn ngữ thị giác:

- **Ước lượng 17 khớp xương cơ thể với YOLO11s-pose [13]:** Trên từng khung hình camera CCTV (chuẩn hóa độ phân giải suy luận `imgsz = 800`), mô hình YOLO11s-pose đồng thời phát hiện hộp bao người và tọa độ 17 khớp xương theo chuẩn COCO (gồm 5 khớp vùng đầu: mũi, hai mắt, hai tai; cùng vai, khuỷu tay, cổ tay, hông, gối, cổ chân).
- **Theo dõi ổn định định danh đối tượng bằng BoT-SORT [1]:** Thuật toán BoT-SORT kết hợp bộ lọc Kalman và bù chuyển động camera giúp duy trì ổn định mã định danh (`track_id`) của từng học sinh xuyên suốt các khung hình liên tiếp ngay cả khi học sinh di chuyển nhanh hoặc bị che khuất một phần.
- **Luật động học chuẩn hóa theo kích thước thân (Scale-Invariant Kinematics):** Để ngưỡng phát hiện hoạt động nhất quán với cả học sinh đứng gần camera lẫn cuối sân chơi mà không phụ thuộc độ phân giải pixel tuyệt đối, vận tốc tương đối của khớp tay (`j ∈ {7, 8, 9, 10}` là khuỷu tay và cổ tay) so với tâm cơ thể và khoảng cách chuẩn hóa giữa cặp học sinh `(A, B)` được tính theo phương trình (2.3) và (2.4):

$$v_{arm}(t) = \max_{j \in \{7,8,9,10\}} \frac{\sqrt{(\Delta x_j - \Delta c_x)^2 + (\Delta y_j - \Delta c_y)^2}}{S_{torso} \cdot \Delta t} \eqno(2.3)$$

$$d_{norm}(A, B) = \frac{\sqrt{(c_{x,A} - c_{x,B})^2 + (c_{y,A} - c_{y,B})^2}}{\frac{1}{2}(S_{torso,A} + S_{torso,B})} \eqno(2.4)$$

Trong đó: $(\Delta x_j, \Delta y_j)$ là độ dịch chuyển pixel của khớp tay thứ $j$ trong khoảng thời gian $\Delta t$ (đơn vị: giây); $(\Delta c_x, \Delta c_y)$ là độ dịch chuyển tâm hộp bao cơ thể (việc trừ vận tốc tâm giúp triệt tiêu báo nhầm khi học sinh chỉ chạy nhanh ngang khung hình); $S_{torso}$ (đơn vị: pixel) là kích thước thân chuẩn hóa tính từ khoảng cách vai–hông kết hợp biên kích thước hộp bao nhằm tránh mẫu số sụt đột ngột khi một em bị đẩy ngã; $v_{arm}(t)$ (đơn vị: body-scales/giây) là vận tốc vung tay chuẩn hóa; và $d_{norm}(A, B)$ (không thứ nguyên) là khoảng cách tương đối giữa hai học sinh. Hệ thống kết hợp kiểm tra cổ tay/khuỷu tay chạm vùng hộp bao đối phương (`limb_hits_box`), tốc độ hạ thấp vùng đầu (`vy_head`) phát hiện té ngã và bộ lọc biểu quyết theo cửa sổ thời gian trượt (chỉ kích hoạt khi nghi vấn lặp lại liên tục $\ge 0,35$ giây trong cửa sổ $1,0$ giây).

### 2.6.2 Làm mờ khuôn mặt bảo vệ trẻ em và Xác minh ngữ cảnh Tầng 2 (VLM)

Để tuân thủ triệt để quyền riêng tư trẻ em theo Nghị định 13/2023/NĐ-CP [3], toàn bộ khung hình đầu ra trước khi ghi clip bằng chứng (`1,5` giây trước đến `1,5` giây sau sự kiện) và trước khi gửi sang Tầng 2 đều được áp dụng bộ lọc **làm mờ Gaussian trên vùng khuôn mặt** xác định trực tiếp từ 5 khớp vùng đầu của YOLO11-pose (mũi, hai mắt, hai tai). Hệ thống không trích xuất, không lưu trữ và không nhận diện sinh trắc học khuôn mặt học sinh.

Chỉ khi Tầng 1 vượt ngưỡng động học, Tầng 2 mới được kích hoạt nhằm tiết kiệm chi phí tính toán và loại bỏ tối đa báo nhầm (như khoác vai, đập tay, chạy đùa): dịch vụ ghép 06 khung hình đã làm mờ mặt trải đều trong sự kiện thành một ảnh lưới **Contact Sheet 3×2** gửi tới **Gemini Vision API** [5] yêu cầu trả về kết quả JSON có cấu trúc gồm phân loại sự cố (`FIGHT`, `PUSHING`, `FALL`, `PLAYFUL`, `NORMAL`), mức độ nghiêm trọng và giải thích tiếng Việt. Kết quả cuối cùng kèm ảnh chụp khoảnh khắc đỉnh điểm và clip bằng chứng được đẩy qua webhook bảo mật (`X-Vision-Secret`) về `Classo-Backend` để thông báo tức thì lên trung tâm Camera của Ban Giám Hiệu.
