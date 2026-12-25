# CHƯƠNG 3. KẾT QUẢ THỰC NGHIỆM

## 3.1 Thiết kế hệ thống

### 3.1.1 Biểu đồ Use Case (Mô hình sử dụng)

Hệ thống Classo phục vụ năm nhóm tác nhân con người trực tiếp vận hành tại **Trường Tiểu học Kim Đồng (`TH-KD`)** gồm Ban Giám Hiệu (`SCHOOL_ADMIN`), Giáo viên (`TEACHER`), Cán bộ Y tế trường học (`SCHOOL_NURSE`), Phụ huynh (`PARENT`) và Học sinh (`STUDENT`), cùng tác nhân tự động là Hệ thống nền (hàng đợi BullMQ, cổng WebSocket, dịch vụ thông báo đẩy FCM, dịch vụ thị giác máy tính `Classo-Vision` và phân hệ `Classo AI RAG`). Toàn bộ các ca sử dụng và ranh giới phân quyền được mô hình hóa tại **Hình 3.1**.

- **Ban Giám Hiệu / Quản trị viên (`SCHOOL_ADMIN`):** Đăng nhập JWT và xem KPI tổng quan toàn trường (`/admin`); cấu hình trường học, niên khóa, học kỳ và danh mục môn học (`/admin/settings`); quản lý lớp học, giáo viên, ma trận phân công và hồ sơ học sinh – phụ huynh (`/admin/classes`, `/admin/teachers`, `/admin/students`); nhập/xuất danh sách học sinh Excel hàng loạt (`/admin/students/import`); lập thời khóa biểu tuần và lịch thi (`/admin/timetable`); khóa sổ điểm, xem thống kê học lực và nhật ký kiểm toán (`/admin/audit`); quản trị kho tri thức AI RAG 18 bộ tài liệu (`/admin/rag`); giám sát Trung tâm Camera AI 2 tầng (`/admin/cameras`); quản lý hóa đơn học phí VietQR (`/admin/tuition`), phiếu đồng ý (`/admin/consents`) và chốt suất ăn cắt cơm (`/admin/meals`).
- **Giáo viên (`TEACHER` — GVCN và GV Bộ môn):** Điểm danh 1-chạm 04 trạng thái (`/teacher/attendance`); duyệt đơn xin nghỉ học tự động đồng bộ sổ điểm danh (`/teacher/leave-requests`); nhập sổ điểm – nhận xét chuẩn Thông tư 27/2020/TT-BGDĐT [2] và giao bài tập (`/teacher/grades`); theo dõi danh sách việc cần làm, phiếu đồng ý, suất ăn bán trú và nhật ký uống thuốc của lớp (`/teacher/checklist`, `/teacher/consents`, `/teacher/meals`, `/teacher/medications`); gửi thông báo, đăng bảng tin và trò chuyện với phụ huynh (`/feed`, `/chat`).
- **Cán bộ Y tế trường học (`SCHOOL_NURSE`):** Thẩm định ảnh đơn thuốc bác sĩ, phê duyệt hoặc từ chối phiếu dặn uống thuốc của phụ huynh, ghi nhận từng cữ uống thuốc theo quy chuẩn 3 Đúng (`/teacher/medications`) và theo dõi hồ sơ dị ứng thực phẩm của học sinh bán trú.
- **Phụ huynh (`PARENT`):** Xem Trung tâm Việc cần làm hôm nay và Tóm tắt tuần học tập (`/parent`, `/parent/weekly-digest`); theo dõi chuyên cần, bảng điểm – nhận xét (`/parent/grades`); nộp đơn xin nghỉ học (`/parent/leave-requests`); xác nhận đã đọc thông báo (`/parent/notifications`); ký phiếu đồng ý điện tử (`/parent/consents`); xem hóa đơn và quét mã VietQR học phí (`/parent/tuition`); nộp phiếu dặn uống thuốc (`/parent/medications`); báo cắt cơm trước 08:00 và khai báo dị ứng thực phẩm (`/parent/meals`); xem camera lớp học theo khung giờ cho phép; nhắn tin với giáo viên và hỏi đáp Trợ lý AI RAG.
- **Học sinh (`STUDENT`):** Tra cứu thời khóa biểu cá nhân, bảng điểm riêng tư, lịch thi, tích hoàn thành bài tập về nhà (`/student`), xem bảng tin và hỏi đáp Trợ lý AI học tập.

```mermaid
flowchart LR
    subgraph LeftActors["Tác nhân Nhà trường"]
        direction TB
        Admin(["Ban Giám Hiệu\n(SCHOOL_ADMIN)"])
        Teacher(["Giáo viên\n(TEACHER)"])
        Nurse(["Y tế trường học\n(SCHOOL_NURSE)"])
    end

    subgraph Classo["Hệ thống Classo Multi-Tenant (Trường Tiểu học Kim Đồng)"]
        direction TB
        UC1(("1. Đăng nhập JWT & Hồ sơ"))
        UC2(("2. Quản trị Lớp, GV, HS & Excel"))
        UC3(("3. TKB, Lịch thi & Khóa sổ điểm"))
        UC4(("4. Kho tri thức AI RAG & Audit"))
        UC5(("5. Điểm danh 1-chạm & Đơn nghỉ"))
        UC6(("6. Sổ điểm TT27 & Bài tập"))
        UC7(("7. Phiếu đồng ý, VietQR & Cắt cơm"))
        UC8(("8. Dặn uống thuốc & Dị ứng"))
        UC9(("9. Trung tâm Camera AI 2 tầng"))
        UC10(("10. Thông báo, Bảng tin & Chat"))
        UC11(("11. Hỏi đáp Trợ lý AI & Tóm tắt"))
    end

    subgraph RightActors["Gia đình & Hệ thống nền"]
        direction TB
        Parent(["Phụ huynh\n(PARENT)"])
        Student(["Học sinh\n(STUDENT)"])
        System(["Hệ thống nền\n(BullMQ / WS / AI / Vision)"])
    end

    Admin --> UC1 & UC2 & UC3 & UC4 & UC7 & UC9 & UC10
    Teacher --> UC1 & UC5 & UC6 & UC7 & UC10
    Nurse --> UC1 & UC8

    UC1 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10 & UC11 --- Parent
    UC1 & UC3 & UC6 & UC10 & UC11 --- Student
    UC2 & UC4 & UC5 & UC9 & UC10 & UC11 -.-> System
```

*Hình 3.1: Biểu đồ Use Case tổng quát của hệ thống Classo.*

### 3.1.2 Biểu đồ Lớp (Class Diagram)

Biểu đồ lớp mô tả cấu trúc tĩnh của toàn bộ **34 lớp thực thể (model)** định nghĩa trong `Classo-Backend/prisma/schema.prisma`, được tổ chức khoa học theo Nguyên tắc Mỏ neo thành năm phân nhóm chức năng và minh họa trực quan tại **Hình 3.2**:

1. **Nhóm Lõi Đa trường và Tổ chức học vụ (12 model):** `School` (Tenant gốc), `User`, `UserSchoolRole`, `AcademicYear`, `Semester`, `Teacher`, `Student`, `ParentStudentRelation`, `Class`, `ClassStudent`, `Subject`, `TeacherAssignment`.
2. **Nhóm Nghiệp vụ Học tập và Đánh giá (06 model):** `AttendanceRecord`, `LeaveRequest`, `GradeEntry`, `Homework`, `HomeworkCompletion`, `ExamSchedule`.
3. **Nhóm Giao tiếp, Thiết bị và Kiểm toán (04 model):** `Notification`, `NotificationAcknowledgement`, `DeviceToken`, `AuditLog`.
4. **Nhóm Trí tuệ nhân tạo RAG & Camera An toàn (04 model):** `RagDocument`, `DocumentChunk` (`pgvector`), `ClassroomCamera`, `CameraAlertEvent`.
5. **Nhóm Bán trú Tiểu học, Y tế và Học phí VietQR (08 model):** `ConsentForm`, `ConsentResponse`, `TuitionInvoice`, `TuitionPayment`, `MedicationRequest`, `MedicationLog`, `MealCutRequest`, `StudentDietaryProfile`.

```mermaid
classDiagram
    direction TB
    class School {
        +UUID id
        +String code
        +String name
        +Json settings
        +SchoolStatus status
    }
    class User {
        +UUID id
        +String phone
        +String passwordHash
        +String fullName
    }
    class UserSchoolRole {
        +UUID userId
        +UUID schoolId
        +Role role
    }
    class AcademicYear {
        +UUID id
        +String name
        +Boolean isCurrent
    }
    class Semester {
        +UUID id
        +String name
        +Boolean isCurrent
    }
    class Class {
        +UUID id
        +Int gradeLevel
        +String name
        +UUID homeroomTeacherId
    }
    class Teacher {
        +UUID id
        +String teacherCode
        +String specialtySubject
    }
    class Student {
        +UUID id
        +String studentCode
        +String fullName
        +String status
    }
    class Subject {
        +UUID id
        +String name
        +Int gradeLevel
    }
    class AttendanceRecord {
        +Date date
        +AttendanceStatus status
    }
    class LeaveRequest {
        +Date fromDate
        +Date toDate
        +LeaveStatus status
    }
    class GradeEntry {
        +AssessmentType assessmentType
        +Decimal score
        +String comment
    }
    class Homework {
        +String title
        +DateTime dueDate
    }
    class ExamSchedule {
        +String title
        +DateTime examDate
        +String room
    }
    class Notification {
        +String title
        +String category
    }
    class AuditLog {
        +String action
        +String entityName
        +Json oldValue
        +Json newValue
    }
    class RagDocument {
        +String title
        +String audience
        +String status
    }
    class DocumentChunk {
        +Int chunkIndex
        +Vector768 embedding
    }
    class ClassroomCamera {
        +String name
        +String zoneType
        +Boolean parentViewEnabled
        +Boolean aiEnabled
    }
    class CameraAlertEvent {
        +String eventType
        +Float peakArmSpeed
        +Boolean stage2Verified
        +String status
    }
    class ConsentForm {
        +String title
        +String category
        +DateTime deadline
    }
    class TuitionInvoice {
        +String invoiceCode
        +Int totalAmount
        +String status
    }
    class MedicationRequest {
        +String medicineName
        +String prescriptionImageUrl
        +String status
    }
    class MealCutRequest {
        +Date mealDate
        +Int refundAmount
        +String status
    }

    School "1" --> "*" UserSchoolRole
    User "1" --> "*" UserSchoolRole
    School "1" --> "*" AcademicYear
    AcademicYear "1" --> "*" Semester
    AcademicYear "1" --> "*" Class
    School "1" --> "*" Teacher
    School "1" --> "*" Student
    School "1" --> "*" Subject
    Class "1" --> "*" AttendanceRecord
    Student "1" --> "*" AttendanceRecord
    Student "1" --> "*" LeaveRequest
    Student "1" --> "*" GradeEntry
    Subject "1" --> "*" GradeEntry
    Semester "1" --> "*" GradeEntry
    Class "1" --> "*" Homework
    Class "1" --> "*" ExamSchedule
    School "1" --> "*" Notification
    School "1" --> "*" AuditLog
    School "1" --> "*" RagDocument
    RagDocument "1" --> "*" DocumentChunk
    Class "1" --> "*" ClassroomCamera
    ClassroomCamera "1" --> "*" CameraAlertEvent
    Class "1" --> "*" ConsentForm
    Student "1" --> "*" TuitionInvoice
    Student "1" --> "*" MedicationRequest
    Student "1" --> "*" MealCutRequest
```

*Hình 3.2: Biểu đồ Lớp (Class Diagram) đại diện cấu trúc cốt lõi và vệ tinh của hệ thống Classo.*

### 3.1.3 Thiết kế Cơ sở dữ liệu (ERD 34 bảng theo Nguyên tắc Mỏ neo)

Cơ sở dữ liệu Classo được triển khai trên PostgreSQL 16 tích hợp phần mở rộng `pgvector` [9], gồm chính xác **34 bảng dữ liệu** và **05 kiểu liệt kê** (`Role` 06 vai trò, `AttendanceStatus`, `LeaveStatus`, `AssessmentType`, `SchoolStatus`) khai báo trong `Classo-Backend/prisma/schema.prisma`. Mọi bảng nghiệp vụ đều gắn khóa ngoại `school_id` kèm chỉ mục nhằm đảm bảo cô lập tuyệt đối dữ liệu giữa các trường học.

Nhằm trình bày trực quan và rõ nét toàn bộ liên kết giữa 34 bảng mà không làm giảm kích thước chữ khi in ấn, sơ đồ thực thể liên kết (ERD) được tách thành hai phân lớp bổ trợ cho nhau: **Hình 3.3** biểu diễn 18 bảng thuộc Nhóm Lõi Đa trường, Tổ chức học vụ và Nghiệp vụ học tập – đánh giá; **Hình 3.4** biểu diễn 16 bảng vệ tinh thuộc Nhóm Giao tiếp, Kiểm toán, AI RAG, Camera AI 2 tầng và Bán trú – Y tế – Học phí VietQR gắn vào các bảng Mỏ neo (`schools`, `users`, `classes`, `students`).

```mermaid
erDiagram
    schools ||--o{ user_school_roles : "phan_quyen"
    users ||--o{ user_school_roles : "giu_vai_tro"
    schools ||--o{ academic_years : "quan_ly"
    academic_years ||--o{ semesters : "chia_hoc_ky"
    academic_years ||--o{ classes : "mo_lop"
    schools ||--o{ teachers : "co_gv"
    users ||--o| teachers : "ho_so_gv"
    schools ||--o{ students : "co_hs"
    users ||--o| students : "ho_so_hs"
    users ||--o{ parent_student_relations : "la_phu_huynh"
    students ||--o{ parent_student_relations : "cua_hoc_sinh"
    teachers ||--o{ classes : "chu_nhiem"
    classes ||--o{ class_students : "xep_lop"
    students ||--o{ class_students : "thuoc_lop"
    schools ||--o{ subjects : "danh_muc_mon"
    teachers ||--o{ teacher_assignments : "giang_day"
    classes ||--o{ teacher_assignments : "tai_lop"
    subjects ||--o{ teacher_assignments : "mon_hoc"
    classes ||--o{ attendance_records : "diem_danh"
    students ||--o{ attendance_records : "chuyen_can"
    students ||--o{ leave_requests : "xin_nghi"
    students ||--o{ grade_entries : "bang_diem"
    subjects ||--o{ grade_entries : "diem_mon"
    semesters ||--o{ grade_entries : "trong_ky"
    classes ||--o{ homeworks : "giao_btvn"
    homeworks ||--o{ homework_completions : "hoan_thanh"
    students ||--o{ homework_completions : "nop_bai"
    classes ||--o{ exam_schedules : "lich_thi"
```

*Hình 3.3: Sơ đồ thực thể liên kết (ERD) phân lớp 1 – Nhóm Lõi Đa trường, Học vụ và Đánh giá (18 bảng).*

```mermaid
erDiagram
    schools ||--o{ notifications : "phat_tin"
    notifications ||--o{ notification_acknowledgements : "xac_nhan_doc"
    users ||--o{ notification_acknowledgements : "nguoi_xac_nhan"
    users ||--o{ device_tokens : "thiet_bi_fcm"
    schools ||--o{ audit_logs : "kiem_toan"
    schools ||--o{ rag_documents : "kho_tri_thuc"
    rag_documents ||--o{ document_chunks : "vector_768d"
    classes ||--o{ classroom_cameras : "gan_camera"
    classroom_cameras ||--o{ camera_alert_events : "canh_bao_ai"
    classes ||--o{ consent_forms : "phieu_dong_y"
    consent_forms ||--o{ consent_responses : "phan_hoi_ky"
    students ||--o{ consent_responses : "cua_hoc_sinh"
    students ||--o{ tuition_invoices : "hoa_don_hp"
    tuition_invoices ||--o{ tuition_payments : "doi_soat_vietqr"
    students ||--o{ medication_requests : "dan_uong_thuoc"
    medication_requests ||--o{ medication_logs : "nhat_ky_uong"
    students ||--o{ meal_cut_requests : "bao_cat_com"
    students ||--o| student_dietary_profiles : "di_ung_thuc_pham"
```

*Hình 3.4: Sơ đồ thực thể liên kết (ERD) phân lớp 2 – Nhóm Giao tiếp, AI RAG, Camera AI và Bán trú Y tế (16 bảng).*

**Bảng 3.1** tóm tắt kiến trúc phân nhóm của toàn bộ 34 bảng cơ sở dữ liệu; đặc tả chi tiết từng cột dữ liệu, kiểu dữ liệu, khóa chính/khóa ngoại và ràng buộc của tất cả 34 bảng được trình bày đầy đủ tại **Phụ lục A** (`Bảng A.1` đến `Bảng A.34`) để đảm bảo tính cô đọng của phần nội dung chính.

#### Bảng 3.1: Tổng hợp kiến trúc 34 bảng CSDL Classo theo Nguyên tắc Mỏ neo

| Phân nhóm | Số bảng | Danh sách các bảng dữ liệu | Mục đích & Tham chiếu Từ điển |
|---|---:|---|---|
| **1. Lõi Đa trường & Học vụ** | 12 | `schools`, `users`, `user_school_roles`, `academic_years`, `semesters`, `teachers`, `students`, `parent_student_relations`, `classes`, `class_students`, `subjects`, `teacher_assignments` | Các bảng Mỏ neo quản lý trường, tài khoản, phân quyền RBAC/ABAC, niên khóa, lớp học và phân công (`Bảng A.1` – `Bảng A.12`). |
| **2. Học tập & Đánh giá TT27** | 6 | `attendance_records`, `leave_requests`, `grade_entries`, `homeworks`, `homework_completions`, `exam_schedules` | Điểm danh 1-chạm, đơn nghỉ học tự đồng bộ, sổ điểm – nhận xét, bài tập về nhà và lịch thi (`Bảng A.13` – `Bảng A.18`). |
| **3. Giao tiếp, Thiết bị & Kiểm toán** | 4 | `notifications`, `notification_acknowledgements`, `device_tokens`, `audit_logs` | Thông báo phân cấp kèm xác nhận đã đọc, bảng tin, chat, token FCM và nhật ký kiểm toán NĐ 13 (`Bảng A.19` – `Bảng A.22`). |
| **4. AI RAG & Camera AI 2 Tầng** | 4 | `rag_documents`, `document_chunks`, `classroom_cameras`, `camera_alert_events` | Kho tri thức vector 768 chiều (`pgvector`) và quản lý camera, cảnh báo an toàn AI 2 tầng (`Bảng A.23` – `Bảng A.26`). |
| **5. Bán trú, Y tế & Học phí VietQR** | 8 | `consent_forms`, `consent_responses`, `tuition_invoices`, `tuition_payments`, `medication_requests`, `medication_logs`, `meal_cut_requests`, `student_dietary_profiles` | Phiếu đồng ý điện tử, hóa đơn & đối soát VietQR, phiếu dặn uống thuốc có Y tế duyệt, cắt cơm trước 08:00 và dị ứng thực phẩm (`Bảng A.27` – `Bảng A.34`). |

### 3.1.4 Biểu đồ Hoạt động và Tuần tự

Ba quy trình nghiệp vụ cốt lõi nhất của hệ thống được mô hình hóa chi tiết nhằm minh họa sự phối hợp giữa Frontend, Backend, cơ sở dữ liệu, WebSocket và dịch vụ AI:

- **Luồng Đơn xin nghỉ học trực tuyến tự động đồng bộ Điểm danh** (minh họa tại **Hình 3.5**): Khi phụ huynh nộp đơn và giáo viên chủ nhiệm bấm phê duyệt, hệ thống tự động tạo hoặc cập nhật bản ghi `EXCUSED_ABSENCE` vào bảng `attendance_records`, ghi `AuditLog` và đẩy thông báo tức thì qua WebSocket/FCM.
- **Luồng Hỏi đáp Classo AI RAG phân tầng, che giấu PII và gọi công cụ** (minh họa tại **Hình 3.6**): Thực thi song song truy vấn công cụ dữ liệu cấu trúc đúng quyền và tìm kiếm lai có tiền lọc SQL trên 18 bộ tài liệu, che giấu PII trước khi gửi Gemini 3.5 Flash Lite và ghi nhật ký `ASK_RAG`.
- **Luồng Giám sát An toàn Học đường AI 2 Tầng** (minh họa tại **Hình 3.7**): Xử lý khung hình thời gian thực tại biên với YOLO11s-pose + BoT-SORT + làm mờ khuôn mặt 5 khớp đầu, gửi Contact Sheet 3×2 xác minh qua Gemini Vision và đẩy cảnh báo thời gian thực `camera:alert` về trung tâm Camera của Ban Giám Hiệu.

```mermaid
flowchart TD
    subgraph Parent["Phụ huynh (Web / Mobile)"]
        P1([Bắt đầu]) --> P2["Chọn con, ngày nghỉ,\nlý do & ảnh minh chứng"]
        P2 --> P3["POST /api/v1/leave-requests"]
        P4["Nhận thông báo kết quả\nqua WebSocket / FCM"] --> P5([Kết thúc])
    end

    subgraph Backend["Classo-Backend (LeaveRequestsService)"]
        B1["Kiểm tra ParentStudentRelation\n& school_id từ JWT"] --> B2["Lưu LeaveRequest (PENDING)"]
        B2 --> B3["Phát WS leave:submitted tới GVCN"]
        B4["Kiểm tra quyền GVCN/BGH\n& Cập nhật trạng thái"] --> D1{"Phê duyệt?"}
        D1 -->|APPROVED| B5["Upsert AttendanceRecord\n(EXCUSED_ABSENCE) từng ngày"]
        D1 -->|REJECTED| B6["Lưu reviewNote lý do từ chối"]
        B5 --> B7["Ghi AuditLog (APPROVE_LEAVE)"]
        B6 --> B8["Ghi AuditLog (REJECT_LEAVE)"]
        B7 --> B9["Phát WS leave:reviewed & FCM"]
        B8 --> B9
    end

    subgraph Teacher["Giáo viên chủ nhiệm"]
        T1["Mở /teacher/leave-requests"] --> T2["Xem chi tiết & minh chứng"]
        T2 --> T3["PATCH /leave-requests/:id/review"]
    end

    P3 --> B1
    B3 --> T1
    T3 --> B4
    B9 --> P4
```

*Hình 3.5: Biểu đồ Hoạt động luồng Đơn xin nghỉ học trực tuyến và tự động đồng bộ Điểm danh.*

```mermaid
sequenceDiagram
    autonumber
    actor User as Phụ huynh / Học sinh
    participant UI as Giao diện AI
    participant RAG as RagService
    participant Tools as RagToolsService
    participant Ret as pgvector Search
    participant PII as PiiMasker
    participant LLM as Gemini 3.5 Flash Lite

    User->>UI: Đặt câu hỏi về con & quy chế trường
    UI->>RAG: POST /api/v1/rag/ask (Bearer JWT)
    RAG->>Ret: resolveAccessScope(userId, schoolId, role)
    Ret-->>RAG: Phạm vi {roleAudience, classIds, studentIds}
    par Gọi 14 công cụ đúng phân quyền
        RAG->>Tools: getChildGrades / getChildAttendance / ...
        Tools-->>RAG: Dữ liệu cấu trúc thực từ PostgreSQL
    and Tìm kiếm lai có Tiền lọc SQL
        RAG->>Ret: Pre-Filter school_id + audience + Hybrid Score
        Ret-->>RAG: Top-K đoạn tài liệu kèm hybridScore
    end
    RAG->>PII: mask(câu hỏi + ngữ cảnh)
    PII-->>RAG: Prompt ẩn danh ([HS_1], [SDT_n], [CCCD_n])
    RAG->>LLM: Sinh câu trả lời Markdown theo Persona vai trò
    LLM-->>RAG: Phản hồi tiếng Việt kèm trích dẫn [1], [2]
    RAG->>PII: unmask(chỉ khôi phục tên an toàn [HS_1])
    RAG-->>UI: Trả answer, citations[], toolsUsed[], piiMaskedCount
    UI-->>User: Hiển thị thẻ Markdown & badge trích dẫn bấm được
```

*Hình 3.6: Biểu đồ Tuần tự luồng Hỏi đáp Classo AI RAG phân tầng theo vai trò, che giấu PII và gọi công cụ.*

```mermaid
sequenceDiagram
    autonumber
    participant Cam as Camera CCTV
    participant S1 as Vision Tầng 1 (YOLO11s-pose)
    participant S2 as Vision Tầng 2 (Gemini Vision)
    participant API as Backend (/cameras/ai-events)
    participant DB as PostgreSQL
    participant BGH as Web BGH (/admin/cameras)

    Cam->>S1: Đọc khung hình liên tục (Queue maxsize=1)
    S1->>S1: 17 khớp xương + BoT-SORT + Blur mặt 5 khớp đầu (NĐ 13)
    alt Vượt ngưỡng động học >= 0.35s trong cửa sổ 1.0s
        S1->>S1: Cắt clip 1.5s pre/post & ảnh đỉnh điểm
        S1->>S2: Gửi Contact Sheet 3x2 (đã làm mờ mặt)
        S2-->>S1: JSON {is_incident, category, severity, reason_vi}
        S1->>API: POST /api/v1/cameras/ai-events (X-Vision-Secret)
        API->>DB: Lưu CameraAlertEvent & AuditLog
        API-->>BGH: Phát Socket.io camera:alert realtime
        BGH-->>API: PATCH /alerts/:id/review (CONFIRMED / FALSE_ALARM)
    end
```

*Hình 3.7: Biểu đồ Tuần tự luồng Giám sát An toàn Học đường AI 2 Tầng (`Classo-Vision` ⇄ `Classo-Backend`).*

### 3.1.5 Thiết kế RESTful API và Sự kiện WebSocket

Toàn bộ giao tiếp giữa ứng dụng khách (Web, Mobile, Edge AI) và dịch vụ hậu đài tuân thủ chuẩn RESTful với tiền tố `/api/v1` và được xuất tài liệu OpenAPI tự động tại `/api/docs`. **Bảng 3.2** tổng hợp đầy đủ **25 bộ điều khiển với 135 điểm cuối REST API**, và **Bảng 3.3** mô tả danh mục các sự kiện thời gian thực trên không gian tên WebSocket `/realtime`.

#### Bảng 3.2: Tổng hợp các nhóm điểm cuối RESTful API (tiền tố `/api/v1` – 135 điểm cuối)

| Nhóm API (Controller) | Số lượng | Các điểm cuối tiêu biểu | Vai trò được phép |
|---|---:|---|---|
| `/auth` | 2 | `POST /login`, `GET /me` | Công khai (`/login`), Mọi vai trò đã xác thực |
| `/schools` | 3 | `GET /current`, `PATCH /current`, `GET /dashboard` | Mọi vai trò (xem), `SCHOOL_ADMIN` (sửa/KPI) |
| `/academic-years` | 5 | `GET /`, `GET /current`, `POST /`, `PATCH /:id/set-current`, `PATCH /semesters/:semesterId/set-current` | `SCHOOL_ADMIN` (quản trị), Mọi vai trò (xem) |
| `/classes` | 6 | `GET /`, `GET /stats`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` | `SCHOOL_ADMIN`, `TEACHER` (xem lớp phụ trách) |
| `/subjects`, `/teachers`, `/assignments` | 9 | CRUD môn học (2), hồ sơ giáo viên (4) và ma trận phân công giảng dạy (3) | `SCHOOL_ADMIN` |
| `/students` | 11 | CRUD học sinh, `GET /my-children`, `GET /import/template`, `POST /import/preview`, `POST /import/commit`, `GET /import/jobs/:jobId`, `GET /export` | `SCHOOL_ADMIN`, `TEACHER`, `PARENT` (`/my-children`) |
| `/attendance` | 5 | `GET /stats`, `GET /my-children`, `GET /my-records`, `GET /class/:classId`, `POST /class/:classId/bulk` | `TEACHER`/`SCHOOL_ADMIN` (điểm danh), `PARENT`/`STUDENT` (xem) |
| `/leave-requests` | 4 | `POST /`, `GET /my-children`, `GET /inbox`, `PATCH /:id/review` | `PARENT` (nộp/xem), `TEACHER`/`SCHOOL_ADMIN` (duyệt) |
| `/grades` | 6 | `GET /sheet`, `POST /bulk`, `GET /my-children`, `GET /my-grades`, `PATCH /semesters/:semesterId/lock`, `GET /analytics` | `TEACHER` (nhập), `SCHOOL_ADMIN` (khóa/thống kê), `PARENT`/`STUDENT` (xem) |
| `/learning` | 7 | CRUD `homeworks`, `PATCH /homeworks/:id/toggle`, CRUD `exams` | `TEACHER`/`SCHOOL_ADMIN` (tạo/xóa), `STUDENT` (tích hoàn thành) |
| `/timetable` | 3 | `GET /my-schedule`, `GET /class/:classId`, `PUT /class/:classId` | `SCHOOL_ADMIN` (cập nhật), Mọi vai trò (xem) |
| `/notifications` | 12 | `POST /`, `GET /recipients`, `GET /inbox`, `GET /sent`, `PATCH /:id/acknowledge`, `GET /:id/receipts`, `POST /:id/remind`, `POST/DELETE/GET /devices/*` | `SCHOOL_ADMIN`/`TEACHER` (gửi/đối soát), Mọi vai trò (nhận & xác nhận) |
| `/feed` & `/chat` | 9 | CRUD bài viết/thích/bình luận `/feed/*` (5); phòng chat, gửi/đọc tin `/chat/rooms/*` (4) | Mọi vai trò (theo phạm vi trường & phòng) |
| `/audit-logs` | 1 | `GET /` (lọc theo hành động, tìm kiếm, phân trang) | `SCHOOL_ADMIN` |
| `/rag` | 8 | `POST /ask`, `GET /digest`, `GET /search`, `GET/POST/DELETE /documents`, `POST /documents/upload`, `POST /reindex-school` | Mọi vai trò (`/ask`, `/digest`), `SCHOOL_ADMIN` (quản trị 18 bộ tài liệu) |
| `/cameras` | 12 | CRUD camera, `POST /seed-defaults`, `POST /:id/ping`, `POST /:id/access-session`, `POST /ai-events`, `POST /ai-events/simulate`, `GET /alerts`, `PATCH /alerts/:id/review`, `GET /audit-logs` | `SCHOOL_ADMIN` (quản trị), `TEACHER`/`PARENT` (xem đúng quyền), `STUDENT` bị chặn `403` |
| `/consents` | 7 | CRUD phiếu đồng ý điện tử, ký xác nhận (`APPROVED`/`DECLINED`), thống kê chưa phản hồi & nhắc lại | `SCHOOL_ADMIN`/`TEACHER` (tạo/theo dõi), `PARENT` (ký xác nhận) |
| `/tuition` | 5 | Phát hành hóa đơn theo lớp, sinh mã VietQR động, `POST /webhook/:provider`, `PATCH /invoices/:id/verify-payment` | `SCHOOL_ADMIN` (phát hành/duyệt), `PARENT` (chỉ xem & quét VietQR), Webhook |
| `/medications` | 5 | Nộp phiếu dặn thuốc (bắt buộc ảnh đơn), Y tế trường duyệt, ghi nhận từng cữ uống (`MedicationLog`) | `PARENT` (nộp/xem), `SCHOOL_NURSE`/`SCHOOL_ADMIN` (duyệt), `SCHOOL_NURSE`/`TEACHER` (ghi cữ) |
| `/parent` (`parent-portal`) | 4 | `GET /today` (Action Center), `GET /weekly-digest`, `GET /timetable`, `GET /teacher/checklist` | `PARENT`, `TEACHER` |
| `/meals` | 7 | Báo cắt cơm trước 08:00, hủy cắt cơm, tổng hợp danh sách cắt cơm theo lớp/trường, cập nhật hồ sơ dị ứng thực phẩm | `PARENT` (báo cắt cơm/dị ứng), `SCHOOL_ADMIN`/`TEACHER` (chốt suất ăn) |
| `/health` | 1 | `GET /` (kiểm tra trạng thái API & PostgreSQL) | Công khai |

#### Bảng 3.3: Danh mục sự kiện thời gian thực WebSocket (namespace `/realtime`)

| Tên sự kiện | Hướng truyền | Phạm vi phòng (Room) | Ý nghĩa nghiệp vụ |
|---|---|---|---|
| `joinClass` / `joinChatRoom` | Client → Server | `school:{id}:class:{id}`, `chat:{roomKey}` | Đăng ký lắng nghe sự kiện theo lớp hoặc phòng trò chuyện |
| `attendance:alert` | Server → Client | `user:{parentId}` | Cảnh báo tức thì tới phụ huynh khi học sinh vắng hoặc đi muộn |
| `leave:submitted` / `leave:reviewed` | Server → Client | `user:{teacherId}` / `user:{parentId}` | Cập nhật trạng thái đơn xin nghỉ học ngay khi nộp hoặc duyệt |
| `notification:new` | Server → Client | `school:{id}` / `class:{id}` / `user:{id}` | Đẩy thông báo phân cấp mới vào hộp thư và chuông thông báo |
| `feed:new` | Server → Client | `school:{id}` | Cập nhật bài đăng mới trên bảng tin trường học |
| `chat:message` / `chat:typing` | Hai chiều | `chat:{roomKey}` | Truyền tải tin nhắn trò chuyện và trạng thái đang nhập |
| `camera:alert` | Server → Client | `school:{id}` | Cảnh báo an toàn AI 2 tầng tức thì từ `Classo-Vision` lên Live Wall `/admin/cameras` |

## 3.2 Cài đặt, môi trường triển khai và kết quả kiểm thử tự động

### 3.2.1 Môi trường phát triển và quy trình khởi chạy

Hệ thống được cài đặt và kiểm chứng trên môi trường Windows 11 với đầy đủ các dịch vụ chạy đồng bộ:

- **Hạ tầng dữ liệu (`Classo-Infra/docker-compose.yml`):** Docker Desktop chạy 03 container gồm `pgvector/pgvector:pg16` (cổng `5433:5432`), `redis:7-alpine` bật lưu bền vững `--appendonly yes` (cổng `6379:6379`) và `adminer:latest` (cổng `8082:8080`). Khởi chạy bằng lệnh `pnpm infra:up`.
- **Dịch vụ hậu đài (`Classo-Backend`):** Node.js 20+, `pnpm`, áp dụng đầy đủ bản di trú Prisma (`34 bảng + pgvector`) bằng `npx prisma migrate deploy`, nạp bộ dữ liệu chuẩn Tiểu học của **Trường Tiểu học Kim Đồng (`TH-KD`, Khối 1–5, 32 học sinh, 06 lớp `1A1`–`5A2`, 11 CBGV + Y tế trường `SCHOOL_NURSE`, 27 phụ huynh gồm 05 gia đình 2 con, 18 bộ tài liệu RAG với 129 đoạn vector)** bằng `npx prisma db seed` và khởi chạy tại cổng `4100`.
- **Ứng dụng Web (`Classo-Frontend`):** Khởi động Next.js 14 bằng `pnpm dev:frontend` tại cổng `3100` với toàn bộ **38 trang giao diện**.
- **Dịch vụ AI Vision (`Classo-Vision`):** Python 3.12 + PyTorch CUDA trên GPU NVIDIA GeForce RTX 3050, `ultralytics` (`YOLO11s-pose`), `BoT-SORT`, `FastAPI` (`uvicorn worker:app --port 8100`) cùng Notebook kiểm thử Google Colab (`Classo_Vision_Colab.ipynb`).
- **Ứng dụng di động (`Classo-Mobile`):** Flutter SDK (`>=3.22.0`), cài gói `flutter pub get`, kiểm thử bằng `flutter test` và chạy trên máy ảo Android / thiết bị thật bằng `flutter run`.

### 3.2.2 Kiến trúc đóng gói Production bằng Docker và Nginx

Để sẵn sàng triển khai thí điểm thực tế, hệ thống được đóng gói sản xuất trong `Classo-Infra/docker-compose.prod.yml` và `Classo-Infra/nginx/classo.conf`:

- **Ảnh Docker đa tầng không dùng quyền `root`:** Cả `Classo-Backend/Dockerfile` (tự chạy `prisma migrate deploy` khi khởi động và kiểm tra sức khỏe tại `/api/v1/health`) lẫn `Classo-Frontend/Dockerfile` (chế độ `NEXT_OUTPUT=standalone` giảm kích thước ảnh) đều chạy bằng tài khoản không đặc quyền.
- **Mạng nội bộ cô lập và Nginx Reverse Proxy:** 05 container (`postgres`, `redis`, `backend`, `frontend`, `nginx`) vận hành trong mạng Docker nội bộ; chỉ cổng HTTP/HTTPS của Nginx tiếp xúc bên ngoài để định tuyến `/api/`, hỗ trợ nâng cấp giao thức WebSocket cho `/socket.io/`, nén Gzip và chèn đồng bộ các tiêu đề bảo mật HTTP. Cấu hình vượt qua kiểm tra cú pháp `docker compose config --quiet` với mã thoát `0`.

### 3.2.3 Kết quả kiểm thử tự động và kiểm toán bảo mật

Toàn bộ các phân hệ nghiệp vụ, khả năng cách ly đa trường, kiểm soát bảo mật và suy luận thị giác máy tính đã được kiểm chứng thực tế và tổng hợp tại **Bảng 3.4**.

#### Bảng 3.4: Tổng hợp kết quả kiểm thử tự động và thực nghiệm toàn hệ thống Classo

| Thành phần | Công cụ kiểm thử | Phạm vi kiểm thử chính | Kết quả thực tế |
|---|---|---|---|
| **Backend Unit & Security** (`Classo-Backend`) | Jest (`ts-jest`) | 14 bộ kiểm thử (`students-excel`, `attendance`, `leave-requests`, `grades`, `audit`, `notifications`, `feed`, `timetable`, `chat`, `learning`, `rag`, `cameras`, `parent-modules`, `tenant-isolation`) | **14/14 suites – 59/59 tests PASS**, `nest build` PASS (0 lỗi) |
| **Cách ly Đa trường & Bảo mật** | `tenant-isolation.spec.ts`, `cameras.service.spec.ts` | Kiểm chứng `RateLimitGuard` (429), `RolesGuard` (403), chặn đọc chéo `schoolId`, chặn phụ huynh xem đơn/camera lớp khác hoặc giờ ngủ trưa, chặn `STUDENT` xem camera, chặn rò rỉ tài liệu RAG liên vai trò | **PASS 100%** |
| **Frontend Build & E2E** (`Classo-Frontend`) | Next.js Build + Playwright | Biên dịch tĩnh **38 trang** (gồm đầy đủ các cổng `/admin/*`, `/teacher/*`, `/parent/*`, `/student`, `/feed`, `/chat`) và 03 bộ kịch bản E2E | **38/38 pages build PASS** (0 lỗi TS/ESLint); 03 kịch bản Playwright sẵn sàng |
| **AI Vision 2 Tầng** (`Classo-Vision`) | PyTorch CUDA (RTX 3050) + AIRTLab CCTV | Chạy suy luận `YOLO11s-pose + BoT-SORT + Face Blur NĐ 13` trên 05 clip CCTV thật (`cam_alert_pushing.mp4` và `cam_normal_1..4.mp4`) | Bắt chuẩn **1/1 sự cố xô xát** (`v = 5,25 scales/s`, `IoU = 0,233`), **0 báo nhầm** trên 04 clip thường |
| **Mobile App** (`Classo-Mobile`) | `flutter test` | 04 tệp kiểm thử (`app_smoke_test`, `auth_repository_test` cho 04 vai trò, `offline_cache_service_test`, `portal_repository_test`) | **6/6 tests PASS** |

## 3.3 Giao diện và kết quả thực nghiệm theo từng chức năng

Hệ thống đã được kết nối đồng bộ với dữ liệu thực tế của **Trường Tiểu học Kim Đồng (`TH-KD`)** trên PostgreSQL 16 và chụp lại trực tiếp toàn bộ màn hình vận hành xuyên suốt các nhóm người dùng.

### 3.3.1 Chức năng Đăng nhập và Phân luồng vai trò (`/login`)

Trang đăng nhập (`Classo-Frontend/src/app/login/page.tsx`) hỗ trợ xác thực số điện thoại hoặc email kết hợp mật khẩu qua `POST /api/v1/auth/login` có bảo vệ `RateLimitGuard` (tối đa 15 lần/phút/IP). Sau khi giải mã JWT, hệ thống tự động điều hướng về đúng cổng làm việc của từng vai trò như minh họa tại **Hình 3.8**.

> **[IMG:fig_3_6.png | Hình 3.8: Giao diện trang Đăng nhập hệ thống Classo (`/login`).]**

### 3.3.2 Phân hệ Ban Giám Hiệu: Tổng quan, Học vụ và Import Excel (`/admin/*`)

Phân hệ Ban Giám Hiệu cung cấp thanh điều hướng chuyên biệt bên trái (`AdminSidebarNav`) kết nối trực tiếp dữ liệu PostgreSQL:

- **Bảng điều khiển Tổng quan (`/admin`):** Hiển thị các thẻ KPI tổng hợp thực tế của Trường Tiểu học Kim Đồng (sĩ số 32 học sinh, 11 CBGV, 06 lớp `1A1`–`5A2`, tỷ lệ chuyên cần và đơn nghỉ chờ duyệt) như tại **Hình 3.9**.
- **Quản lý Lớp học, Giáo viên và Học sinh (`/admin/classes`, `/admin/teachers`, `/admin/students`):** Hỗ trợ lọc theo Khối 1–5, gán GVCN, phân công môn chuyên biệt và liên kết tài khoản phụ huynh như thể hiện tại **Hình 3.10**.
- **Nhập/Xuất Excel hàng loạt (`/admin/students/import`):** Cho phép tải mẫu `.xlsx`, xem trước lỗi từng dòng bằng Zod và chạy nền BullMQ khi nhập trên 100 học sinh như minh họa tại **Hình 3.11**.
- **Quản lý Thời khóa biểu và Lịch thi (`/admin/timetable`):** Cho phép lập lưới thời khóa biểu 2 buổi/ngày từng lớp (`1A1`–`5A2`) kèm kiểm tra trùng tiết và quản lý lịch kiểm tra định kỳ như tại **Hình 3.12**.
- **Khóa sổ điểm, Thống kê học lực và Nhật ký kiểm toán (`/admin/audit`):** Cho phép Hiệu trưởng khóa/mở khóa sổ điểm theo học kỳ, theo dõi phân bố kết quả đánh giá và tra cứu toàn bộ nhật ký kiểm toán (`AuditLog`) như minh họa tại **Hình 3.13**.

> **[IMG:fig_3_7.png | Hình 3.9: Giao diện Bảng điều khiển Tổng quan Ban Giám Hiệu (`/admin`).]**

> **[IMG:fig_3_8.png | Hình 3.10: Giao diện Quản lý Lớp học và Hồ sơ học vụ (`/admin/classes`).]**

> **[IMG:fig_3_9.png | Hình 3.11: Giao diện Nhập danh sách học sinh hàng loạt từ Excel có kiểm tra lỗi (`/admin/students/import`).]**

> **[IMG:fig_3_10.png | Hình 3.12: Giao diện Quản lý Thời khóa biểu và Lịch kiểm tra (`/admin/timetable`).]**

> **[IMG:fig_3_11.png | Hình 3.13: Giao diện Khóa sổ điểm, Thống kê học lực và Nhật ký Kiểm toán (`/admin/audit`).]**

### 3.3.3 Quản trị Kho tri thức Classo AI RAG (`/admin/rag`)

Trang quản trị kho tri thức (`Classo-Frontend/src/app/admin/rag/page.tsx`, minh họa tại **Hình 3.14**) quản lý toàn bộ **18 bộ tài liệu quy chế và cẩm nang phân tầng** (`ALL_SCHOOL`, `ROLE_ADMIN`, `ROLE_TEACHER`, `ROLE_PARENT`, `ROLE_STUDENT`, `GRADE`, `CLASS` với `129` đoạn vector ở trạng thái `READY`), hỗ trợ nạp thêm tệp `.txt`/`.docx`, kiểm thử hỏi đáp trực tiếp có hiển thị nguồn trích dẫn `[1], [2]` kèm số thực thể PII đã che giấu, và công cụ kiểm thử tìm kiếm lai hiển thị tách bạch `vectorScore`, `ftsScore` và `hybridScore`.

> **[IMG:fig_3_12.png | Hình 3.14: Giao diện Quản trị Kho tri thức và Kiểm thử Classo AI RAG (`/admin/rag`).]**

### 3.3.4 Phân hệ Giáo viên: Điểm danh 1-chạm, Duyệt đơn nghỉ và Sổ điểm Zero-Lag (`/teacher/*`)

Phân hệ Giáo viên tối ưu tối đa tốc độ thao tác hằng ngày cho GVCN và GV bộ môn:

- **Điểm danh 1-chạm (`/teacher/attendance`):** Cho phép chọn lớp và ngày, chuyển nhanh 04 trạng thái chuyên cần hoặc bấm *“Đánh dấu tất cả Có mặt”* và tự động đồng bộ học sinh có đơn nghỉ đã duyệt (**Hình 3.15**).
- **Hộp thư Đơn xin nghỉ học (`/teacher/leave-requests`):** Hiển thị đơn nghỉ từ phụ huynh kèm ảnh minh chứng; phê duyệt 1-chạm tự cập nhật bảng điểm danh và báo ngược về phụ huynh (**Hình 3.16**).
- **Sổ điểm điện tử Zero-Lag và Giao bài tập (`/teacher/grades`):** Cho phép điều hướng ô bằng phím mũi tên và phím `Enter`, hỗ trợ đánh giá chuẩn Tiểu học theo Thông tư 27/2020/TT-BGDĐT [2], bắt buộc ghi lý do khi sửa điểm đã lưu và tự khóa khi Ban Giám Hiệu đóng kỳ (**Hình 3.17**).

> **[IMG:fig_3_13.png | Hình 3.15: Giao diện Điểm danh 1-chạm của Giáo viên (`/teacher/attendance`).]**

> **[IMG:fig_3_14.png | Hình 3.16: Giao diện Hộp thư Phê duyệt Đơn xin nghỉ học (`/teacher/leave-requests`).]**

> **[IMG:fig_3_15.png | Hình 3.17: Giao diện Sổ điểm điện tử Zero-Lag và Giao bài tập (`/teacher/grades`).]**

### 3.3.5 Phân hệ Phụ huynh và Trợ lý AI (`/parent/*`)

Cổng Phụ huynh được thiết kế theo dạng thẻ trực quan, thân thiện trên cả máy tính và điện thoại di động. Trang tổng quan (`/parent`, minh họa tại **Hình 3.18**) hiển thị Trung tâm Việc cần làm hôm nay, trạng thái chuyên cần tức thì của từng con (hỗ trợ chuyển nhanh đối với 05 gia đình có 2 con cùng học tại trường), thẻ Camera lớp học theo khung giờ cho phép và Trợ lý AI Classo có định dạng Markdown rõ ràng kèm trích dẫn nguồn bấm được. Trang bảng điểm (`/parent/grades`, minh họa tại **Hình 3.19**) hiển thị chi tiết điểm đánh giá định kỳ và nhận xét từng môn học của giáo viên.

> **[IMG:fig_3_16.png | Hình 3.18: Giao diện Cổng Phụ huynh và Trợ lý AI Classo (`/parent`).]**

> **[IMG:fig_3_17.png | Hình 3.19: Giao diện Bảng điểm và Nhận xét học tập của con (`/parent/grades`).]**

### 3.3.6 Phân hệ Học sinh (`/student`)

Trang cổng Học sinh (`Classo-Frontend/src/app/student/page.tsx`, minh họa tại **Hình 3.20**) tổng hợp thời khóa biểu tuần Thứ 2 – Thứ 6, bảng điểm cá nhân bảo mật riêng tư (không xem được điểm của bạn khác), danh sách bài tập về nhà có ô tích đánh dấu hoàn thành lưu trực tiếp PostgreSQL, lịch kiểm tra học kỳ và Trợ lý AI học sinh.

> **[IMG:fig_3_18.png | Hình 3.20: Giao diện Cổng Học sinh tích hợp Thời khóa biểu, Bảng điểm và Bài tập (`/student`).]**

### 3.3.7 Giao tiếp thời gian thực: Bảng tin trường học và Chat (`/feed`, `/chat`)

Hai phân hệ giao tiếp dùng chung kết nối trực tiếp Socket.io `/realtime`: **Bảng tin trường học (`/feed`, Hình 3.21)** cho phép Ban Giám Hiệu và Giáo viên đăng/ghim sự kiện bán trú – hoạt động ngoại khóa, Phụ huynh và Học sinh thích và bình luận tức thì; **Nhắn tin thời gian thực (`/chat`, Hình 3.22)** chia bố cục hai cột giữa danh sách phòng Chat lớp học và Chat 1-1 riêng tư giữa giáo viên với phụ huynh.

> **[IMG:fig_3_19.png | Hình 3.21: Giao diện Bảng tin trường học thời gian thực (`/feed`).]**

> **[IMG:fig_3_20.png | Hình 3.22: Giao diện Nhắn tin thời gian thực lớp học và 1-1 (`/chat`).]**

### 3.3.8 Ứng dụng di động Flutter (`Classo-Mobile`)

Ứng dụng di động Flutter đồng bộ thiết kế Material 3 với bảng màu `Classo Tokens` và kết nối trực tiếp API thực của `Classo-Backend`. Thanh điều hướng dưới cùng tự động phân tách theo từng vai trò đăng nhập, tích hợp lưu đệm ngoại tuyến (`OfflineCacheService`) và quản lý token FCM. **Hình 3.23** minh họa bộ màn hình Đăng nhập, Trang chủ Phụ huynh và Bảng điểm; **Hình 3.24** minh họa các màn hình bán trú mở rộng trên di động gồm Thực đơn – Báo cắt cơm, Phiếu đồng ý điện tử và Tóm tắt tuần học tập.

> **[IMG:fig_3_21.png | Hình 3.23: Giao diện Di động – Đăng nhập, Trang chủ Phụ huynh và Bảng điểm.]**

> **[IMG:fig_3_22.png | Hình 3.24: Giao diện Di động – Thực đơn bán trú/Cắt cơm, Phiếu đồng ý điện tử và Tóm tắt tuần học tập.]**

### 3.3.9 Quản lý Camera Lớp học & Giám sát An toàn AI 2 Tầng (`/admin/cameras`)

Trung tâm Camera Lớp học (`Classo-Frontend/src/app/admin/cameras/page.tsx`) kết hợp dịch vụ Python `Classo-Vision` cho phép Hiệu trưởng giám sát đồng thời 09 camera (06 lớp `1A1`–`5A2`, Cổng Chính, Bếp ăn bán trú và Sân chơi) trên **Live Wall 3×3** hiển thị khung xương YOLO11-pose, mã ID BoT-SORT, làm mờ khuôn mặt trẻ em và watermark NĐ 13 (**Hình 3.25**). Khi Tầng 1 và Tầng 2 xác nhận sự cố xô xát, cảnh báo lập tức xuất hiện trong **Hộp thư Cảnh báo AI 2 Tầng** kèm ảnh chụp khoảnh khắc đỉnh điểm (`v = 5,25 scales/s`, `IoU = 0,233`), clip bằng chứng 1,5 giây trước/sau và nút xác nhận hoặc gắn nhãn báo nhầm (**Hình 3.26**).

> **[IMG:fig_3_23.png | Hình 3.25: Giao diện Trung tâm Camera Lớp học Live Wall 3×3 có khung xương YOLO11-pose & Watermark NĐ 13 (`/admin/cameras`).]**

> **[IMG:fig_3_24.png | Hình 3.26: Hộp thư Cảnh báo AI 2 Tầng hiển thị Ảnh chụp khoảnh khắc xô xát và Clip bằng chứng (`/admin/cameras`).]**

### 3.3.10 Các Phân hệ Mở rộng Cổng Phụ huynh, Y tế Học đường & Học phí VietQR

Đáp ứng trọn vẹn thực tế trường Tiểu học bán trú, hệ thống tích hợp liên thông các phân hệ Học phí đối soát VietQR (`/parent/tuition`, `/admin/tuition`), Phiếu dặn uống thuốc bán trú 3 Đúng có Y tế trường (`SCHOOL_NURSE`) thẩm định ảnh đơn bác sĩ (`/parent/medications`, `/teacher/medications`), Báo cắt cơm trước 08:00 kèm hoàn trừ suất ăn và Hồ sơ dị ứng thực phẩm (`/parent/meals`, `/admin/meals`). Giao diện thực tế của phân hệ Học phí VietQR và Phiếu dặn uống thuốc được trình bày tại **Hình 3.27**.

> **[IMG:fig_3_25.png | Hình 3.27: Giao diện Phân hệ Học phí VietQR (`/parent/tuition`) và Phiếu dặn uống thuốc có Y tế trường duyệt (`/parent/medications`).]**
