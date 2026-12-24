# CHƯƠNG 3: THIẾT KẾ HỆ THỐNG VÀ KẾT QUẢ THỰC NGHIỆM

## 3.1 Thiết kế hệ thống

### 3.1.1 Biểu đồ Use Case (Mô hình sử dụng)

Hệ thống Classo phục vụ bốn nhóm tác nhân con người tương ứng với bốn vai trò vận hành trong trường học (`SCHOOL_ADMIN`, `TEACHER`, `PARENT`, `STUDENT`) cùng một tác nhân tự động là Hệ thống nền (gồm hàng đợi BullMQ, cổng WebSocket, dịch vụ thông báo đẩy FCM và phân hệ Classo AI RAG):

- **Ban Giám Hiệu / Quản trị viên (`SCHOOL_ADMIN`):**
  - Đăng nhập hệ thống và xem bảng điều khiển KPI tổng quan toàn trường (`/admin`).
  - Cấu hình thông tin trường học, niên khóa, học kỳ và danh mục môn học (`/admin/settings`).
  - Quản lý danh sách lớp học, giáo viên, ma trận phân công giảng dạy và hồ sơ học sinh – phụ huynh (`/admin/classes`, `/admin/teachers`, `/admin/students`).
  - Nhập/xuất danh sách học sinh hàng loạt bằng tệp Excel chuẩn (`/admin/students/import`).
  - Lập thời khóa biểu tuần theo lớp và lịch thi toàn trường (`/admin/timetable`).
  - Phát thông báo phân cấp (toàn trường, khối, lớp, cá nhân) và đăng/ghim bài trên bảng tin (`/admin/notifications`, `/feed`).
  - Khóa/mở khóa sổ điểm theo học kỳ, xem thống kê học lực toàn trường và tra cứu nhật ký kiểm toán (`/admin/audit`).
  - Quản trị kho tri thức AI RAG: nạp tài liệu quy chế (`.txt`/`.docx`), tái lập chỉ mục dữ liệu trường và kiểm thử tìm kiếm/hỏi đáp (`/admin/rag`).
- **Giáo viên (`TEACHER` — GVCN và GV Bộ môn):**
  - Điểm danh học sinh 1-chạm theo lớp/ngày với 04 trạng thái (`/teacher/attendance`).
  - Xem hộp thư và phê duyệt/từ chối đơn xin nghỉ học của lớp phụ trách (`/teacher/leave-requests`).
  - Nhập/chỉnh sửa điểm số môn được phân công trên sổ điểm Excel-like, nhập lý do khi sửa điểm cũ và giao bài tập về nhà (`/teacher/grades`).
  - Gửi thông báo lớp/cá nhân, tham gia bảng tin và trò chuyện thời gian thực với phụ huynh (`/teacher/notifications`, `/feed`, `/chat`).
- **Phụ huynh (`PARENT`):**
  - Theo dõi chuyên cần hôm nay, lịch sử điểm danh và bảng điểm chi tiết của con em mình (`/parent`, `/parent/grades`).
  - Nộp đơn xin nghỉ học trực tuyến kèm minh chứng và theo dõi trạng thái duyệt (`/parent/leave-requests`).
  - Xem thời khóa biểu, hộp thư thông báo, bảng tin trường học và nhắn tin 1-1/nhóm lớp với giáo viên (`/parent/notifications`, `/feed`, `/chat`).
  - Tra cứu quy chế nhà trường và tình hình học tập của con qua Trợ lý AI RAG (`ClassoAiAssistant`, Mobile `AiAssistantView`).
- **Học sinh (`STUDENT`):**
  - Xem thời khóa biểu cá nhân, bảng điểm riêng tư, lịch thi và đánh dấu hoàn thành bài tập về nhà (`/student`).
  - Nhận thông báo, xem bảng tin trường học, tham gia chat lớp và hỏi đáp với Trợ lý AI về lịch học, bài tập và nội quy.
- **Hệ thống nền (BullMQ / WebSocket / AI RAG / FCM):**
  - Tự động đồng bộ đơn nghỉ học đã duyệt sang bảng điểm danh, đẩy cảnh báo vắng mặt và thông báo phân cấp qua WebSocket/FCM, xử lý nền tác vụ nhập Excel (>100 dòng) và băm/nhúng tài liệu vào `pgvector`, tự động ghi nhật ký kiểm toán và che giấu PII trước khi gọi LLM.

```mermaid
flowchart LR
    Admin(["Ban Giám Hiệu\n(SCHOOL_ADMIN)"])
    Teacher(["Giáo viên\n(TEACHER)"])
    Parent(["Phụ huynh\n(PARENT)"])
    Student(["Học sinh\n(STUDENT)"])
    System(["Hệ thống nền\n(BullMQ / WS / AI / FCM)"])

    subgraph Classo["Hệ thống Classo Multi-Tenant"]
        UC1(("Đăng nhập JWT &\nQuản lý hồ sơ"))
        UC2(("Quản trị Trường, Niên khóa,\nLớp, GV, HS & Phân công"))
        UC3(("Import/Export Excel\nhàng loạt"))
        UC4(("Lập Thời khóa biểu\n& Lịch thi"))
        UC5(("Khóa sổ điểm, Thống kê\n& Nhật ký Kiểm toán"))
        UC6(("Quản trị Kho tri thức\nClasso AI RAG"))
        UC7(("Điểm danh 1-chạm &\nCảnh báo vắng mặt"))
        UC8(("Nộp & Phê duyệt Đơn\nxin nghỉ học trực tuyến"))
        UC9(("Sổ điểm điện tử &\nGiao/Hoàn thành BTVN"))
        UC10(("Thông báo phân cấp,\nBảng tin & Chat Realtime"))
        UC11(("Hỏi đáp Trợ lý AI RAG\n& Tóm tắt hôm nay"))
    end

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6
    Admin --> UC10

    Teacher --> UC1
    Teacher --> UC7
    Teacher --> UC8
    Teacher --> UC9
    Teacher --> UC10

    Parent --> UC1
    Parent --> UC8
    Parent --> UC9
    Parent --> UC10
    Parent --> UC11

    Student --> UC1
    Student --> UC4
    Student --> UC9
    Student --> UC10
    Student --> UC11

    UC3 -.-> System
    UC6 -.-> System
    UC7 -.-> System
    UC8 -.-> System
    UC10 -.-> System
    UC11 -.-> System
```

*Hình 3.1: Biểu đồ Use Case tổng quát của hệ thống Classo.*

### 3.1.2 Biểu đồ Lớp (Class Diagram)

Biểu đồ lớp mô tả cấu trúc tĩnh của các lớp thực thể cốt lõi (ánh xạ trực tiếp từ 23 model trong `Classo-Backend/prisma/schema.prisma`) và mối quan hệ giữa chúng, được tổ chức thành bốn phân nhóm:

1. **Nhóm Lõi Đa trường và Tổ chức học vụ:** `School` (đóng vai trò Tenant gốc), `User`, `UserSchoolRole`, `AcademicYear`, `Semester`, `Class`, `Subject`, `Teacher`, `Student`, `ClassStudent`, `TeacherAssignment`, `ParentStudentRelation`.
2. **Nhóm Nghiệp vụ Học tập và Đánh giá:** `AttendanceRecord`, `LeaveRequest`, `GradeEntry`, `Homework`, `HomeworkCompletion`, `ExamSchedule`.
3. **Nhóm Giao tiếp, Thiết bị và Kiểm toán:** `Notification`, `DeviceToken`, `AuditLog`.
4. **Nhóm Classo AI RAG (`pgvector`):** `RagDocument` và `DocumentChunk`.

```mermaid
classDiagram
    class School {
        +UUID id
        +String code
        +String name
        +Json settings
        +SchoolStatus status
        +getDashboardKPI()
        +updateSettings()
    }
    class User {
        +UUID id
        +String phone
        +String email
        +String passwordHash
        +String fullName
        +login()
        +getProfile()
    }
    class UserSchoolRole {
        +UUID id
        +UUID userId
        +UUID schoolId
        +Role role
    }
    class AcademicYear {
        +UUID id
        +UUID schoolId
        +String name
        +Boolean isCurrent
    }
    class Semester {
        +UUID id
        +UUID academicYearId
        +String name
        +Boolean isCurrent
    }
    class Teacher {
        +UUID id
        +UUID userId
        +UUID schoolId
        +String teacherCode
        +String specialtySubject
    }
    class Student {
        +UUID id
        +UUID userId
        +UUID schoolId
        +String studentCode
        +String fullName
        +String status
    }
    class ParentStudentRelation {
        +UUID id
        +UUID parentId
        +UUID studentId
        +String relationship
        +Boolean isPrimaryContact
    }
    class Class {
        +UUID id
        +UUID schoolId
        +UUID academicYearId
        +Int gradeLevel
        +String name
        +UUID homeroomTeacherId
    }
    class ClassStudent {
        +UUID id
        +UUID classId
        +UUID studentId
        +Int rollNumber
    }
    class Subject {
        +UUID id
        +UUID schoolId
        +String name
        +String code
        +Int gradeLevel
    }
    class TeacherAssignment {
        +UUID id
        +UUID teacherId
        +UUID classId
        +UUID subjectId
    }
    class AttendanceRecord {
        +UUID id
        +UUID schoolId
        +UUID classId
        +UUID studentId
        +Date date
        +AttendanceStatus status
        +bulkUpsert()
    }
    class LeaveRequest {
        +UUID id
        +UUID schoolId
        +UUID studentId
        +Date fromDate
        +Date toDate
        +LeaveStatus status
        +review()
    }
    class GradeEntry {
        +UUID id
        +UUID schoolId
        +UUID studentId
        +UUID subjectId
        +UUID semesterId
        +AssessmentType assessmentType
        +Decimal score
        +computeSubjectAverage()
    }
    class Homework {
        +UUID id
        +UUID schoolId
        +UUID classId
        +UUID subjectId
        +String title
        +DateTime dueDate
    }
    class HomeworkCompletion {
        +UUID id
        +UUID schoolId
        +UUID homeworkId
        +UUID studentId
        +DateTime completedAt
    }
    class ExamSchedule {
        +UUID id
        +UUID schoolId
        +UUID classId
        +String title
        +DateTime examDate
        +String room
    }
    class Notification {
        +UUID id
        +UUID schoolId
        +String title
        +String content
        +String category
        +UUID senderId
    }
    class DeviceToken {
        +UUID id
        +UUID schoolId
        +UUID userId
        +String token
        +String platform
        +Boolean isActive
    }
    class AuditLog {
        +UUID id
        +UUID schoolId
        +UUID userId
        +String action
        +String entityName
        +Json oldValue
        +Json newValue
    }
    class RagDocument {
        +UUID id
        +UUID schoolId
        +String title
        +String sourceType
        +String audience
        +String status
        +Int chunkCount
    }
    class DocumentChunk {
        +UUID id
        +UUID schoolId
        +UUID documentId
        +Int chunkIndex
        +String content
        +Vector768 embedding
        +searchHybrid()
    }

    School "1" --> "*" UserSchoolRole
    User "1" --> "*" UserSchoolRole
    School "1" --> "*" AcademicYear
    AcademicYear "1" --> "*" Semester
    AcademicYear "1" --> "*" Class
    School "1" --> "*" Teacher
    School "1" --> "*" Student
    School "1" --> "*" Subject
    User "1" --> "0..1" Teacher
    User "1" --> "0..1" Student
    User "1" --> "*" ParentStudentRelation
    Student "1" --> "*" ParentStudentRelation
    Class "1" --> "*" ClassStudent
    Student "1" --> "*" ClassStudent
    Teacher "1" --> "*" TeacherAssignment
    Class "1" --> "*" TeacherAssignment
    Subject "1" --> "*" TeacherAssignment
    Class "1" --> "*" AttendanceRecord
    Student "1" --> "*" AttendanceRecord
    Student "1" --> "*" LeaveRequest
    Student "1" --> "*" GradeEntry
    Subject "1" --> "*" GradeEntry
    Semester "1" --> "*" GradeEntry
    Class "1" --> "*" Homework
    Homework "1" --> "*" HomeworkCompletion
    Student "1" --> "*" HomeworkCompletion
    Class "1" --> "*" ExamSchedule
    School "1" --> "*" Notification
    User "1" --> "*" DeviceToken
    School "1" --> "*" AuditLog
    School "1" --> "*" RagDocument
    RagDocument "1" --> "*" DocumentChunk
```

*Hình 3.2: Biểu đồ Lớp (Class Diagram) chi tiết của hệ thống Classo.*

### 3.1.3 Thiết kế Cơ sở dữ liệu (ERD và Từ điển dữ liệu 34 bảng)

Cơ sở dữ liệu Classo được triển khai trên PostgreSQL 16 tích hợp phần mở rộng `pgvector`, định nghĩa bởi **34 bảng dữ liệu** (tuân thủ nghiêm ngặt kiến trúc **Mỏ neo – Bảng vệ tinh** và cột cách ly đa trường `school_id`) cùng 05 kiểu liệt kê (`Role` gồm 06 vai trò kể cả `SCHOOL_NURSE`, `AttendanceStatus`, `LeaveStatus`, `AssessmentType`, `SchoolStatus`) trong `Classo-Backend/prisma/schema.prisma`.

```mermaid
erDiagram
    schools ||--o{ user_school_roles : "co"
    users ||--o{ user_school_roles : "phan_quyen"
    schools ||--o{ academic_years : "quan_ly"
    academic_years ||--o{ semesters : "chia_thanh"
    academic_years ||--o{ classes : "mo_lop"
    schools ||--o{ teachers : "co"
    users ||--o| teachers : "ho_so_gv"
    schools ||--o{ students : "co"
    users ||--o| students : "ho_so_hs"
    users ||--o{ parent_student_relations : "la_phu_huynh"
    students ||--o{ parent_student_relations : "cua_hs"
    teachers ||--o{ classes : "chu_nhiem"
    classes ||--o{ class_students : "xep_lop"
    students ||--o{ class_students : "thuoc_lop"
    schools ||--o{ subjects : "danh_muc"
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
    schools ||--o{ notifications : "phat_tin"
    notifications ||--o{ notification_acknowledgements : "xac_nhan_doc"
    users ||--o{ device_tokens : "thiet_bi_fcm"
    schools ||--o{ audit_logs : "kiem_toan"
    schools ||--o{ rag_documents : "kho_tri_thuc"
    rag_documents ||--o{ document_chunks : "cat_doan_vector"
    classes ||--o{ classroom_cameras : "gan_camera"
    classroom_cameras ||--o{ camera_alert_events : "phat_canh_bao_ai"
    classes ||--o{ consent_forms : "phieu_dong_y"
    consent_forms ||--o{ consent_responses : "phu_huynh_ky"
    students ||--o{ consent_responses : "cho_hoc_sinh"
    students ||--o{ tuition_invoices : "hoa_don_hoc_phi"
    tuition_invoices ||--o{ tuition_payments : "doi_soat_vietqr"
    students ||--o{ medication_requests : "phieu_dan_thuoc"
    medication_requests ||--o{ medication_logs : "nhat_ky_uong_thuoc"
    students ||--o{ meal_cut_requests : "bao_cat_com"
    students ||--o| student_dietary_profiles : "di_ung_thuc_pham"
```

*Hình 3.3: Sơ đồ thực thể liên kết (ERD) cơ sở dữ liệu đa trường Classo (34 bảng).*

Dưới đây là từ điển dữ liệu chi tiết cho toàn bộ **34 bảng** trong cơ sở dữ liệu thực tế:

#### Bảng 3.1.3.1: Bảng `schools` (Trường học – Tenant gốc)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh trường học (mặc định `uuid()`) |
| `code` | `VARCHAR` | Unique, NOT NULL | Mã trường duy nhất (ví dụ: `TH-KD` – Trường Tiểu học Kim Đồng) |
| `name` | `VARCHAR` | NOT NULL | Tên đầy đủ của trường học |
| `address` | `VARCHAR` | Nullable | Địa chỉ trụ sở trường |
| `phone` | `VARCHAR` | Nullable | Số điện thoại liên hệ nhà trường |
| `email` | `VARCHAR` | Nullable | Địa chỉ email nhà trường |
| `logo_url` | `VARCHAR` | Nullable | Đường dẫn ảnh biểu trưng (logo) |
| `settings` | `JSONB` | Default `{}` | Cấu hình động theo trường (`lockedSemesters`, `timetables`) |
| `status` | `SchoolStatus` | Default `ACTIVE` | Trạng thái hoạt động (`ACTIVE`, `INACTIVE`, `SUSPENDED`) |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm khởi tạo |
| `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm cập nhật gần nhất |

#### Bảng 3.1.3.2: Bảng `users` (Người dùng hệ thống)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh người dùng |
| `phone` | `VARCHAR` | Unique, NOT NULL | Số điện thoại đăng nhập |
| `email` | `VARCHAR` | Unique, Nullable | Địa chỉ email đăng nhập |
| `password_hash` | `VARCHAR` | NOT NULL | Mật khẩu đã băm bằng thuật toán Argon2 |
| `full_name` | `VARCHAR` | NOT NULL | Họ và tên đầy đủ |
| `avatar_url` | `VARCHAR` | Nullable | Đường dẫn ảnh đại diện |
| `gender` | `VARCHAR` | Nullable | Giới tính |
| `date_of_birth` | `TIMESTAMP` | Nullable | Ngày sinh |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo tài khoản |
| `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm cập nhật gần nhất |

#### Bảng 3.1.3.3: Bảng `user_school_roles` (Phân quyền người dùng theo trường)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi phân quyền |
| `user_id` | `UUID` | FK (`users`), Unique tổ hợp | Mã người dùng |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `role` | `Role` | Unique tổ hợp, NOT NULL | Vai trò (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `TEACHER`, `SCHOOL_NURSE`, `PARENT`, `STUDENT`) |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm gán quyền |

#### Bảng 3.1.3.4: Bảng `academic_years` (Niên khóa)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh niên khóa |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `name` | `VARCHAR` | NOT NULL | Tên niên khóa (ví dụ: `2026-2027`) |
| `start_date` | `TIMESTAMP` | NOT NULL | Ngày bắt đầu năm học |
| `end_date` | `TIMESTAMP` | NOT NULL | Ngày kết thúc năm học |
| `is_current` | `BOOLEAN` | Default `false` | Đánh dấu niên khóa đang hiện hành |

#### Bảng 3.1.3.5: Bảng `semesters` (Học kỳ)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh học kỳ |
| `academic_year_id` | `UUID` | FK (`academic_years`), NOT NULL | Mã niên khóa chứa học kỳ |
| `name` | `VARCHAR` | NOT NULL | Tên học kỳ (`Học kỳ 1`, `Học kỳ 2`) |
| `start_date` | `TIMESTAMP` | NOT NULL | Ngày bắt đầu học kỳ |
| `end_date` | `TIMESTAMP` | NOT NULL | Ngày kết thúc học kỳ |
| `is_current` | `BOOLEAN` | Default `false` | Đánh dấu học kỳ đang hiện hành |

#### Bảng 3.1.3.6: Bảng `teachers` (Hồ sơ giáo viên)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hồ sơ giáo viên |
| `user_id` | `UUID` | FK (`users`), Unique | Tài khoản người dùng gắn với giáo viên |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `teacher_code` | `VARCHAR` | Unique tổ hợp, NOT NULL | Mã giáo viên duy nhất trong trường |
| `specialty_subject` | `VARCHAR` | Nullable | Môn chuyên môn chính |
| `qualification` | `VARCHAR` | Nullable | Trình độ chuyên môn (Cử nhân, Thạc sĩ...) |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo hồ sơ |

#### Bảng 3.1.3.7: Bảng `students` (Hồ sơ học sinh)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hồ sơ học sinh |
| `user_id` | `UUID` | FK (`users`), Unique, Nullable | Tài khoản đăng nhập của học sinh (nếu có) |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `student_code` | `VARCHAR` | Unique tổ hợp, NOT NULL | Mã học sinh duy nhất trong trường |
| `full_name` | `VARCHAR` | NOT NULL | Họ và tên học sinh |
| `date_of_birth` | `TIMESTAMP` | NOT NULL | Ngày sinh |
| `gender` | `VARCHAR` | NOT NULL | Giới tính |
| `address` | `VARCHAR` | Nullable | Địa chỉ cư trú |
| `status` | `VARCHAR` | Default `STUDYING` | Trạng thái học tập (`STUDYING`, `TRANSFERRED`...) |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo hồ sơ |

#### Bảng 3.1.3.8: Bảng `parent_student_relations` (Quan hệ Phụ huynh – Học sinh)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh liên kết |
| `parent_id` | `UUID` | FK (`users`), Unique tổ hợp | Mã tài khoản phụ huynh |
| `student_id` | `UUID` | FK (`students`), Unique tổ hợp | Mã hồ sơ học sinh |
| `relationship` | `VARCHAR` | NOT NULL | Quan hệ gia đình (`Bố`, `Mẹ`, `Người giám hộ`) |
| `is_primary_contact` | `BOOLEAN` | Default `true` | Đánh dấu liên hệ chính nhận cảnh báo |

#### Bảng 3.1.3.9: Bảng `classes` (Lớp học)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lớp học |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `academic_year_id` | `UUID` | FK (`academic_years`), NOT NULL | Mã niên khóa |
| `grade_level` | `INTEGER` | NOT NULL | Khối lớp (ví dụ: 10, 11, 12) |
| `name` | `VARCHAR` | NOT NULL | Tên lớp (ví dụ: `10A1`, `10A2`) |
| `room_number` | `VARCHAR` | Nullable | Phòng học cố định |
| `homeroom_teacher_id` | `UUID` | FK (`teachers`), Nullable | Mã giáo viên chủ nhiệm |

#### Bảng 3.1.3.10: Bảng `class_students` (Danh sách xếp lớp)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi xếp lớp |
| `class_id` | `UUID` | FK (`classes`), Unique tổ hợp | Mã lớp học |
| `student_id` | `UUID` | FK (`students`), Unique tổ hợp | Mã học sinh |
| `roll_number` | `INTEGER` | Nullable | Số thứ tự trong sổ gọi tên |

#### Bảng 3.1.3.11: Bảng `subjects` (Danh mục môn học)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh môn học |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `name` | `VARCHAR` | NOT NULL | Tên môn học (`Toán`, `Ngữ Văn`, `Tiếng Anh`...) |
| `code` | `VARCHAR` | Unique tổ hợp, NOT NULL | Mã môn học |
| `grade_level` | `INTEGER` | Unique tổ hợp, NOT NULL | Khối lớp áp dụng |

#### Bảng 3.1.3.12: Bảng `teacher_assignments` (Ma trận phân công giảng dạy)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phân công |
| `teacher_id` | `UUID` | FK (`teachers`), Unique tổ hợp | Mã giáo viên bộ môn |
| `class_id` | `UUID` | FK (`classes`), Unique tổ hợp | Mã lớp học được phân công |
| `subject_id` | `UUID` | FK (`subjects`), Unique tổ hợp | Mã môn học phụ trách |

#### Bảng 3.1.3.13: Bảng `attendance_records` (Bản ghi điểm danh)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi điểm danh |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `class_id` | `UUID` | FK (`classes`), Unique tổ hợp | Mã lớp học |
| `student_id` | `UUID` | FK (`students`), Unique tổ hợp | Mã học sinh |
| `date` | `DATE` | Unique tổ hợp, NOT NULL | Ngày điểm danh |
| `status` | `AttendanceStatus` | Default `PRESENT` | Trạng thái (`PRESENT`, `EXCUSED_ABSENCE`, `UNEXCUSED_ABSENCE`, `LATE`) |
| `reason` | `VARCHAR` | Nullable | Lý do vắng/đi muộn hoặc ghi chú |
| `recorded_by` | `UUID` | FK (`users`), NOT NULL | Người thực hiện điểm danh |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm ghi nhận |

#### Bảng 3.1.3.14: Bảng `leave_requests` (Đơn xin nghỉ học trực tuyến)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh đơn xin nghỉ |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `student_id` | `UUID` | FK (`students`), NOT NULL | Mã học sinh xin nghỉ |
| `from_date` | `DATE` | NOT NULL | Ngày bắt đầu nghỉ |
| `to_date` | `DATE` | NOT NULL | Ngày kết thúc nghỉ |
| `reason` | `VARCHAR` | NOT NULL | Lý do xin nghỉ học |
| `attachments` | `JSONB` | Default `[]` | Danh sách tệp/ảnh minh chứng đính kèm |
| `status` | `LeaveStatus` | Default `PENDING` | Trạng thái duyệt (`PENDING`, `APPROVED`, `REJECTED`) |
| `reviewed_by` | `UUID` | FK (`users`), Nullable | Người phê duyệt (GVCN/BGH) |
| `reviewed_at` | `TIMESTAMP` | Nullable | Thời điểm phê duyệt |
| `review_note` | `VARCHAR` | Nullable | Ghi chú phản hồi khi duyệt/từ chối |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm nộp đơn |

#### Bảng 3.1.3.15: Bảng `grade_entries` (Bản ghi điểm số và nhận xét)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi điểm |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `student_id` | `UUID` | FK (`students`), NOT NULL | Mã học sinh |
| `subject_id` | `UUID` | FK (`subjects`), NOT NULL | Mã môn học |
| `semester_id` | `UUID` | FK (`semesters`), NOT NULL | Mã học kỳ |
| `assessment_type` | `AssessmentType` | NOT NULL | Cột điểm (`ORAL`, `MINUTE_15`, `MINUTE_45`, `MID_TERM`, `FINAL_TERM`) |
| `score` | `DECIMAL(4,2)` | Nullable | Điểm số trên thang 0,00 – 10,00 |
| `comment` | `VARCHAR` | Nullable | Nhận xét của giáo viên bộ môn |
| `entered_by` | `UUID` | FK (`users`), NOT NULL | Giáo viên nhập/cập nhật điểm |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo bản ghi |
| `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm cập nhật gần nhất |

#### Bảng 3.1.3.16: Bảng `notifications` (Thông báo, Bảng tin và Tin nhắn)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi thông báo |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `title` | `VARCHAR` | NOT NULL | Tiêu đề thông báo / khóa phòng chat |
| `content` | `TEXT` | NOT NULL | Nội dung văn bản hoặc payload JSON cấu trúc (phạm vi nhận, đã đọc, bình luận) |
| `category` | `VARCHAR` | Default `GENERAL` | Phân loại (`GENERAL`, `URGENT`, `ATTENDANCE`, `FEED_POST`, `CHAT_MESSAGE`) |
| `sender_id` | `UUID` | FK (`users`), NOT NULL | Người gửi |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm phát hành |

#### Bảng 3.1.3.17: Bảng `audit_logs` (Nhật ký kiểm toán)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh nhật ký |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `user_id` | `UUID` | FK (`users`), NOT NULL | Người thực hiện hành động |
| `action` | `VARCHAR` | NOT NULL | Mã hành động (`UPDATE_GRADE`, `LOCK_GRADEBOOK`, `EXPORT_STUDENTS`, `APPROVE_LEAVE`, `ASK_RAG`...) |
| `entity_name` | `VARCHAR` | NOT NULL | Tên thực thể bị tác động |
| `entity_id` | `VARCHAR` | Nullable | Mã định danh bản ghi bị tác động |
| `old_value` | `JSONB` | Nullable | Giá trị trước khi thay đổi |
| `new_value` | `JSONB` | Nullable | Giá trị sau khi thay đổi (gồm lý do sửa điểm) |
| `ip_address` | `VARCHAR` | Nullable | Địa chỉ IP nguồn yêu cầu |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm ghi nhật ký |

#### Bảng 3.1.3.18: Bảng `homeworks` (Bài tập về nhà)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bài tập |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `class_id` | `UUID` | FK (`classes`), Index | Lớp học được giao bài |
| `subject_id` | `UUID` | FK (`subjects`), Nullable | Môn học liên quan |
| `title` | `VARCHAR` | NOT NULL | Tiêu đề bài tập |
| `description` | `TEXT` | Nullable | Nội dung yêu cầu chi tiết |
| `due_date` | `TIMESTAMP` | Nullable | Hạn nộp bài |
| `created_by` | `UUID` | FK (`users`), NOT NULL | Giáo viên giao bài |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo |
| `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm cập nhật |

#### Bảng 3.1.3.19: Bảng `homework_completions` (Trạng thái hoàn thành bài tập)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi hoàn thành |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `homework_id` | `UUID` | FK (`homeworks`), Unique tổ hợp | Mã bài tập về nhà |
| `student_id` | `UUID` | FK (`students`), Unique tổ hợp | Mã học sinh đã hoàn thành |
| `completed_at` | `TIMESTAMP` | NOT NULL | Thời điểm học sinh đánh dấu hoàn thành |

#### Bảng 3.1.3.20: Bảng `exam_schedules` (Lịch kiểm tra / Lịch thi)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lịch thi |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `class_id` | `UUID` | FK (`classes`), Nullable | Lớp thi cụ thể (nếu áp dụng theo lớp) |
| `grade_level` | `INTEGER` | Nullable | Khối thi (nếu áp dụng toàn khối) |
| `subject_id` | `UUID` | FK (`subjects`), Nullable | Môn thi |
| `semester_id` | `UUID` | FK (`semesters`), Nullable | Học kỳ |
| `title` | `VARCHAR` | NOT NULL | Tên kỳ kiểm tra / môn thi |
| `exam_date` | `TIMESTAMP` | NOT NULL | Ngày thi |
| `time_slot` | `VARCHAR` | NOT NULL | Khung giờ thi (ví dụ: `07:30 - 09:00`) |
| `room` | `VARCHAR` | NOT NULL | Phòng thi |
| `notes` | `VARCHAR` | Nullable | Ghi chú phòng thi / vật dụng |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo |
| `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm cập nhật |

#### Bảng 3.1.3.21: Bảng `device_tokens` (Mã thiết bị nhận Push Notification FCM)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi thiết bị |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `user_id` | `UUID` | FK (`users`), Index | Chủ sở hữu thiết bị |
| `token` | `VARCHAR` | Unique, NOT NULL | Mã thiết bị FCM/APNs |
| `platform` | `VARCHAR` | Default `ANDROID` | Nền tảng (`ANDROID`, `IOS`, `WEB`) |
| `device_name` | `VARCHAR` | Nullable | Tên thiết bị hiển thị |
| `is_active` | `BOOLEAN` | Default `true` | Trạng thái còn kích hoạt nhận đẩy |
| `last_used_at` | `TIMESTAMP` | NOT NULL | Lần đồng bộ gần nhất |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm đăng ký |
| `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm cập nhật |

#### Bảng 3.1.3.22: Bảng `rag_documents` (Tài liệu Kho tri thức Classo AI RAG)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh tài liệu |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học sở hữu tài liệu |
| `title` | `VARCHAR` | NOT NULL | Tiêu đề văn bản / quy chế |
| `source_type` | `VARCHAR` | Default `POLICY_DOC` | Nguồn (`POLICY_DOC`, `NOTIFICATION`, `FEED_POST`, `TIMETABLE`, `GRADE_COMMENT`, `LEAVE_REASON`) |
| `source_id` | `VARCHAR` | Nullable | Mã bản ghi nguồn khi đồng bộ tự động |
| `audience` | `VARCHAR` | Default `ALL_SCHOOL` | Phạm vi truy cập (`ALL_SCHOOL`, `GRADE`, `CLASS`, `STUDENT`, `USER`) |
| `grade_level` | `INTEGER` | Nullable | Khối áp dụng (khi `audience = GRADE`) |
| `class_id` | `VARCHAR` | Nullable | Lớp áp dụng (khi `audience = CLASS`) |
| `student_id` | `VARCHAR` | Nullable | Học sinh áp dụng (khi `audience = STUDENT`) |
| `target_user_id` | `VARCHAR` | Nullable | Người dùng áp dụng (khi `audience = USER`) |
| `file_name` | `VARCHAR` | Nullable | Tên tập tin tải lên (`.txt`/`.docx`) |
| `raw_content` | `TEXT` | NOT NULL | Toàn văn nội dung gốc |
| `status` | `VARCHAR` | Default `READY` | Trạng thái xử lý (`PENDING`, `PROCESSING`, `READY`, `FAILED`) |
| `chunk_count` | `INTEGER` | Default `0` | Tổng số đoạn văn bản đã cắt |
| `error_message` | `VARCHAR` | Nullable | Thông báo lỗi (nếu xử lý thất bại) |
| `uploaded_by` | `UUID` | FK (`users`), Nullable | Quản trị viên nạp tài liệu |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm nạp |
| `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm cập nhật |

#### Bảng 3.1.3.23: Bảng `document_chunks` (Đoạn văn bản và Vector 768 chiều `pgvector`)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh đoạn văn bản |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học (dùng cho SQL Pre-Filter) |
| `document_id` | `UUID` | FK (`rag_documents`), NOT NULL | Tài liệu gốc chứa đoạn văn bản |
| `chunk_index` | `INTEGER` | NOT NULL | Thứ tự đoạn trong tài liệu |
| `section_title` | `VARCHAR` | Nullable | Tiêu đề Chương/Điều/Mục tiếng Việt |
| `source_type` | `VARCHAR` | Default `POLICY_DOC` | Loại nguồn tài liệu |
| `audience` | `VARCHAR` | Index tổ hợp | Phạm vi phân quyền (`ALL_SCHOOL`, `ROLE_ADMIN`, `ROLE_TEACHER`, `ROLE_PARENT`, `ROLE_STUDENT`, `GRADE`, `CLASS`, `STUDENT`, `USER`) |
| `grade_level` | `INTEGER` | Nullable | Khối được phép truy xuất |
| `class_id` | `VARCHAR` | Index tổ hợp, Nullable | Lớp được phép truy xuất |
| `student_id` | `VARCHAR` | Index tổ hợp, Nullable | Học sinh được phép truy xuất |
| `target_user_id` | `VARCHAR` | Nullable | Người dùng được phép truy xuất |
| `content` | `TEXT` | NOT NULL | Nội dung văn bản của đoạn |
| `token_count` | `INTEGER` | Default `0` | Ước lượng số lượng token |
| `embedding` | `vector(768)` | HNSW Index, Nullable | Vector ngữ nghĩa 768 chiều (`pgvector`) |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo đoạn |

#### Bảng 3.1.3.24: Bảng `classroom_cameras` (Quản lý Camera Lớp học & Khu vực Trường)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh thiết bị camera |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học (cách ly đa trường) |
| `class_id` | `UUID` | FK (`classes`), Nullable | Lớp học gắn camera (`NULL` với Cổng, Bếp bán trú, Sân chơi) |
| `name` | `VARCHAR` | NOT NULL | Tên camera (VD: `Camera 01 — Lớp 1A1 (P.101)`) |
| `zone_type` | `VARCHAR` | Default `CLASSROOM` | Khu vực (`CLASSROOM`, `GATE`, `CANTEEN`, `PLAYGROUND`, `HALLWAY`) |
| `location` | `VARCHAR` | Nullable | Vị trí lắp đặt chi tiết |
| `stream_protocol` | `VARCHAR` | Default `DEMO_LIVE` | Giao thức phát (`DEMO_LIVE`, `HLS`, `WEBRTC`, `RTSP_PROXY`) |
| `stream_url` | `VARCHAR` | NOT NULL | Đường dẫn luồng video / HLS `.m3u8` hoặc kênh nội bộ |
| `status` | `VARCHAR` | Default `ONLINE` | Trạng thái thiết bị (`ONLINE`, `OFFLINE`, `MAINTENANCE`) |
| `resolution` | `VARCHAR` | Default `1080p` | Độ phân giải luồng phát |
| `is_audio_enabled` | `BOOLEAN` | Default `false` | Bật/tắt thu âm (mặc định tắt để bảo vệ quyền riêng tư) |
| `parent_view_enabled` | `BOOLEAN` | Default `false` | Công tắc BGH cho phép phụ huynh lớp đó xem |
| `parent_view_schedule` | `JSONB` | Nullable | Khung giờ cho phép phụ huynh xem (tự ẩn giờ ngủ trưa bán trú) |
| `ai_enabled` | `BOOLEAN` | Default `true` | Bật/tắt giám sát AI 2 tầng YOLO11-pose |
| `ai_config` | `JSONB` | Nullable | Ngưỡng động học theo góc camera (`armSpeedThr`, `pairDistThr`, `blurFaces`) |
| `last_heartbeat_at` | `TIMESTAMP` | Nullable | Thời điểm kiểm tra kết nối gần nhất |
| `created_at` / `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo và cập nhật |

#### Bảng 3.1.3.25: Bảng `camera_alert_events` (Cảnh báo An toàn Học đường AI 2 Tầng)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh sự kiện cảnh báo |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `camera_id` | `UUID` | FK (`classroom_cameras`), Index | Camera phát hiện sự cố |
| `class_id` | `UUID` | FK (`classes`), Nullable | Lớp học liên quan (nếu có) |
| `event_type` | `VARCHAR` | Default `FIGHT_SUSPECTED` | Loại sự cố (`FIGHT_SUSPECTED`, `FALL_DETECTED`, `CROWD_ANOMALY`) |
| `severity` | `VARCHAR` | Default `MEDIUM` | Mức độ nghiêm trọng (`LOW`, `MEDIUM`, `HIGH`) |
| `stage1_score` | `FLOAT` | Nullable | Điểm tự tin Tầng 1 (YOLO11-pose) |
| `peak_arm_speed` | `FLOAT` | Nullable | Vận tốc tay chuẩn hóa cực đại (`scales/giây`) |
| `max_pair_iou` | `FLOAT` | Nullable | Độ chồng lấn hộp cặp người lớn nhất |
| `track_ids` | `JSONB` | Nullable | Danh sách ID đối tượng theo dõi (BoT-SORT) |
| `stage2_verified` | `BOOLEAN` | Default `false` | Kết quả xác minh của Tầng 2 (Gemini Vision Contact Sheet) |
| `stage2_category` | `VARCHAR` | Nullable | Phân loại Tầng 2 (`FIGHT`, `PUSHING`, `FALL`, `PLAYFUL`, `NORMAL`) |
| `stage2_reason` | `TEXT` | Nullable | Giải thích ngữ cảnh tiếng Việt từ Tầng 2 |
| `clip_url` / `thumbnail_url` | `VARCHAR` | Nullable | Clip bằng chứng (`1.5s pre/post`) và ảnh đỉnh điểm đã làm mờ mặt |
| `status` | `VARCHAR` | Default `NEW`, Index | Quy trình xử lý BGH (`NEW`, `CONFIRMED`, `FALSE_ALARM`, `RESOLVED`) |
| `reviewed_by` / `review_note` / `reviewed_at` | `UUID`/`TEXT`/`TIMESTAMP` | FK (`users`), Nullable | Thông tin BGH xác nhận hoặc gắn nhãn Hard Negative |
| `occurred_at` / `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm xảy ra sự kiện và ghi nhận |

#### Bảng 3.1.3.26: Bảng `notification_acknowledgements` (Xác nhận Đã đọc Thông báo Quan trọng)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lượt xác nhận |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `notification_id` | `UUID` | FK (`notifications`), Unique tổ hợp | Mã thông báo yêu cầu xác nhận |
| `user_id` | `UUID` | FK (`users`), Unique tổ hợp | Phụ huynh / người nhận xác nhận |
| `read_at` | `TIMESTAMP` | NOT NULL | Thời điểm mở đọc thông báo |
| `acknowledged_at` | `TIMESTAMP` | Nullable | Thời điểm bấm xác nhận đã nắm thông tin |
| `ip_address` | `VARCHAR` | Nullable | Địa chỉ IP phục vụ kiểm toán |

#### Bảng 3.1.3.27: Bảng `consent_forms` (Phiếu Đồng ý Điện tử)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phiếu đồng ý |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `title` / `description` | `VARCHAR` / `TEXT` | NOT NULL | Tiêu đề và nội dung chi tiết cần phụ huynh đồng thuận |
| `category` | `VARCHAR` | Default `FIELD_TRIP` | Nhóm (`FIELD_TRIP`, `HEALTH_CHECK`, `EXTRACURRICULAR`, `MEDIA_PHOTO`) |
| `target_scope` | `VARCHAR` | Default `CLASS` | Phạm vi phát hành (`ALL_SCHOOL`, `GRADE`, `CLASS`) |
| `grade_level` / `class_id` | `INT` / `UUID` | FK (`classes`), Nullable | Khối hoặc lớp nhận phiếu |
| `deadline` | `TIMESTAMP` | NOT NULL | Hạn chót phụ huynh phản hồi |
| `attachments` | `JSONB` | Default `[]` | Danh sách tệp đính kèm (kế hoạch, lịch trình) |
| `status` | `VARCHAR` | Default `OPEN` | Trạng thái phiếu (`OPEN`, `CLOSED`) |
| `created_by` | `UUID` | FK (`users`), NOT NULL | BGH hoặc GVCN tạo phiếu |
| `created_at` / `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo và cập nhật |

#### Bảng 3.1.3.28: Bảng `consent_responses` (Phản hồi Ký xác nhận của Phụ huynh)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phản hồi |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `form_id` | `UUID` | FK (`consent_forms`), Unique tổ hợp | Mã phiếu đồng ý |
| `student_id` | `UUID` | FK (`students`), Unique tổ hợp | Học sinh được phụ huynh xác nhận |
| `parent_id` | `UUID` | FK (`users`), NOT NULL | Phụ huynh thực hiện ký xác nhận |
| `decision` | `VARCHAR` | NOT NULL | Quyết định (`APPROVED` – Đồng ý / `DECLINED` – Từ chối) |
| `note` | `TEXT` | Nullable | Ghi chú kèm theo của phụ huynh |
| `ip_address` / `responded_at` | `VARCHAR` / `TIMESTAMP` | Nullable / NOT NULL | Dấu vết IP và thời điểm phản hồi |

#### Bảng 3.1.3.29: Bảng `tuition_invoices` (Hóa đơn Học phí & Bán trú)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hóa đơn |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `student_id` | `UUID` | FK (`students`), Index | Học sinh phát sinh khoản thu |
| `semester_id` | `UUID` | FK (`semesters`), Nullable | Học kỳ áp dụng |
| `invoice_code` | `VARCHAR` | Unique, NOT NULL | Mã hóa đơn định danh cho nội dung chuyển khoản VietQR (VD: `CLS26120001`) |
| `title` | `VARCHAR` | NOT NULL | Tên đợt thu (VD: *Tiền ăn & chăm sóc bán trú tháng 12/2026*) |
| `items` | `JSONB` | Default `[]` | Chi tiết từng khoản thu `[{ name, amount }]` |
| `total_amount` / `paid_amount` | `INTEGER` | NOT NULL / Default `0` | Tổng số tiền phải thu và số tiền đã đối soát |
| `due_date` | `DATE` | NOT NULL | Hạn thanh toán |
| `status` | `VARCHAR` | Default `UNPAID`, Index | Trạng thái (`UNPAID`, `PARTIAL`, `PAID`, `OVERDUE`, `CANCELLED`) |
| `paid_at` / `created_by` | `TIMESTAMP` / `UUID` | Nullable / FK (`users`) | Thời điểm thanh toán đủ và người phát hành |

#### Bảng 3.1.3.30: Bảng `tuition_payments` (Giao dịch Đối soát Thanh toán VietQR / Kế toán)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh giao dịch |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `invoice_id` | `UUID` | FK (`tuition_invoices`), Index | Hóa đơn được đối soát |
| `amount` | `INTEGER` | NOT NULL | Số tiền giao dịch thực nhận (VNĐ) |
| `method` | `VARCHAR` | Default `VIETQR_WEBHOOK` | Phương thức (`VIETQR_WEBHOOK`, `BANK_TRANSFER_MANUAL`, `CASH`) |
| `provider` | `VARCHAR` | Default `SEPAY` | Kênh đối soát (`SEPAY`, `PAYOS`, `CASSO`, `ACCOUNTANT`) |
| `external_tx_id` | `VARCHAR` | Unique, NOT NULL | Mã giao dịch ngân hàng (đảm bảo idempotent, chống ghi nhận trùng) |
| `verified_by` / `note` | `UUID` / `TEXT` | FK (`users`), Nullable | Kế toán xác nhận (nếu duyệt thủ công) và ghi chú |
| `raw_payload` / `paid_at` | `JSONB` / `TIMESTAMP` | Nullable / NOT NULL | Dữ liệu webhook gốc và thời điểm ghi có |

#### Bảng 3.1.3.31: Bảng `medication_requests` (Phiếu Dặn uống thuốc Bán trú)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phiếu dặn thuốc |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `student_id` | `UUID` | FK (`students`), Index | Học sinh cần uống thuốc |
| `parent_id` | `UUID` | FK (`users`), NOT NULL | Phụ huynh gửi phiếu |
| `medicine_name` / `dosage` | `VARCHAR` | NOT NULL | Tên thuốc và liều lượng từng cữ |
| `schedule_times` | `JSONB` | Default `[]` | Danh sách khung giờ uống (VD: `["11:30 - Sau ăn trưa"]`) |
| `start_date` / `end_date` | `DATE` | NOT NULL | Ngày bắt đầu và ngày kết thúc đợt dùng thuốc |
| `prescription_image_url` | `VARCHAR` | NOT NULL | Ảnh chụp đơn thuốc bác sĩ (bắt buộc để đảm bảo an toàn y tế) |
| `allergy_notes` | `TEXT` | Nullable | Lưu ý dị ứng thuốc / thực phẩm |
| `status` | `VARCHAR` | Default `PENDING_NURSE`, Index | Trạng thái (`PENDING_NURSE`, `APPROVED`, `REJECTED`, `COMPLETED`) |
| `reviewed_by` / `reviewed_at` / `nurse_note` | `UUID`/`TIMESTAMP`/`TEXT` | FK (`users`), Nullable | Cán bộ Y tế trường (`SCHOOL_NURSE`) duyệt và ghi chú chuyên môn |

#### Bảng 3.1.3.32: Bảng `medication_logs` (Nhật ký Cho uống thuốc 3 Đúng)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lượt uống thuốc |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `request_id` | `UUID` | FK (`medication_requests`), Index | Phiếu dặn thuốc gốc |
| `administered_date` | `DATE` | NOT NULL | Ngày thực hiện cho uống thuốc |
| `time_slot` | `VARCHAR` | NOT NULL | Khung giờ thực hiện cữ thuốc |
| `administered_by` | `UUID` | FK (`users`), NOT NULL | Y tế trường hoặc GVCN trực tiếp cho uống |
| `status` | `VARCHAR` | Default `GIVEN` | Kết quả (`GIVEN` – Đã uống đủ / `SKIPPED` – Bỏ cữ có lý do) |
| `note` / `administered_at` | `TEXT` / `TIMESTAMP` | Nullable / NOT NULL | Ghi chú tình trạng bé sau uống và thời điểm ghi nhận |

#### Bảng 3.1.3.33: Bảng `meal_cut_requests` (Báo Cắt cơm Bán trú trước 08:00)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lượt báo cắt cơm |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `student_id` | `UUID` | FK (`students`), Unique tổ hợp | Học sinh không ăn bán trú trong ngày |
| `parent_id` | `UUID` | FK (`users`), NOT NULL | Phụ huynh thực hiện báo cắt cơm |
| `meal_date` | `DATE` | Unique tổ hợp, Index | Ngày cắt cơm (bắt buộc báo trước 08:00 sáng) |
| `reason` | `TEXT` | Nullable | Lý do cắt cơm (về nhà ăn trưa / nghỉ học) |
| `refund_amount` | `INTEGER` | Default `35000` | Số tiền hoàn trừ suất ăn bán trú (VNĐ) |
| `status` | `VARCHAR` | Default `CONFIRMED` | Trạng thái (`CONFIRMED`, `CANCELLED`) |
| `created_at` / `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo và cập nhật |

#### Bảng 3.1.3.34: Bảng `student_dietary_profiles` (Hồ sơ Dị ứng Thực phẩm Bán trú)

| Tên trường | Kiểu dữ liệu | Khóa | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hồ sơ dinh dưỡng |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `student_id` | `UUID` | FK (`students`), Unique | Mỗi học sinh có 01 hồ sơ dị ứng riêng |
| `allergens` | `JSONB` | Default `[]` | Danh sách tác nhân dị ứng (hải sản, sữa bò, đậu phộng...) |
| `other_allergy` | `TEXT` | Nullable | Ghi chú dị ứng khác |
| `substitute_note` | `TEXT` | Nullable | Món ăn thay thế nhà bếp cần chuẩn bị khay riêng |
| `updated_by` | `UUID` | FK (`users`), Nullable | Phụ huynh hoặc Y tế trường cập nhật gần nhất |
| `created_at` / `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo và cập nhật |

### 3.1.4 Biểu đồ Hoạt động và Tuần tự

Hai quy trình nghiệp vụ tiêu biểu nhất của hệ thống — (1) luồng nộp và phê duyệt đơn xin nghỉ học tự động đồng bộ sang sổ điểm danh và (2) luồng hỏi đáp Trợ lý AI RAG có tiền lọc quyền, che giấu PII và gọi công cụ — được mô hình hóa lần lượt tại **Hình 3.4** và **Hình 3.5**.

```mermaid
flowchart TD
    subgraph Parent["Phụ huynh (Web / Mobile)"]
        P1([Bắt đầu]) --> P2["Chọn con, ngày nghỉ,\nlý do & ảnh minh chứng"]
        P2 --> P3["Gửi POST /api/v1/leave-requests"]
        P4["Nhận thông báo kết quả\nqua WebSocket / FCM"] --> P5([Kết thúc])
    end

    subgraph Backend["Classo-Backend (LeaveRequestsService)"]
        B1["Kiểm tra ParentStudentRelation\n& school_id từ JWT"] --> B2["Lưu LeaveRequest\n(status = PENDING)"]
        B2 --> B3["Phát sự kiện WS leave:submitted\ntới GVCN lớp"]
        B4["Kiểm tra quyền GVCN/BGH\n& Cập nhật trạng thái"] --> D1{"Phê duyệt?"}
        D1 -->|APPROVED| B5["Tự động upsert AttendanceRecord\n(EXCUSED_ABSENCE) từng ngày nghỉ"]
        D1 -->|REJECTED| B6["Lưu reviewNote lý do từ chối"]
        B5 --> B7["Ghi AuditLog (APPROVE_LEAVE)"]
        B6 --> B8["Ghi AuditLog (REJECT_LEAVE)"]
        B7 --> B9["Phát sự kiện WS leave:reviewed\n& Push Notification"]
        B8 --> B9
    end

    subgraph Teacher["Giáo viên chủ nhiệm"]
        T1["Mở Hộp thư đơn nghỉ\n(/teacher/leave-requests)"] --> T2["Xem chi tiết & minh chứng"]
        T2 --> T3["Bấm Phê duyệt / Từ chối\n(PATCH /leave-requests/:id/review)"]
    end

    P3 --> B1
    B3 --> T1
    T3 --> B4
    B9 --> P4
```

*Hình 3.4: Biểu đồ Hoạt động luồng Đơn xin nghỉ học trực tuyến và tự động đồng bộ Điểm danh.*

```mermaid
sequenceDiagram
    autonumber
    actor User as Phụ huynh / Học sinh
    participant UI as ClassoAiAssistant (Web/Mobile)
    participant RAG as RagService (/api/v1/rag/ask)
    participant Tools as RagToolsService
    participant Ret as RagRetrievalService (pgvector)
    participant PII as PiiMaskerService
    participant LLM as Google Gemini 3.5 Flash Lite
    participant Audit as AuditService

    User->>UI: Nhập câu hỏi (VD: "2 con Minh Khang và Ngọc Hân học thế nào? Báo cắt cơm mấy giờ?")
    UI->>RAG: POST /api/v1/rag/ask (Bearer JWT)
    RAG->>Ret: resolveAccessScope(userId, schoolId, role)
    Ret-->>RAG: Trả phạm vi {roleAudience, classIds, gradeLevels, studentIds, sensitiveNames}
    par Tra cứu dữ liệu có cấu trúc đúng quyền
        RAG->>Tools: Gọi công cụ theo vai trò (VD: getChildGrades, getChildAttendance)
        Tools-->>RAG: Dữ liệu điểm số & chuyên cần thực từ PostgreSQL
    and Tìm kiếm lai có Tiền lọc SQL (18 bộ tài liệu phân tầng)
        RAG->>Ret: searchHybrid(Pre-Filter school_id + ROLE_* + GRADE/CLASS/STUDENT + affinity boost)
        Ret-->>RAG: Top-K đoạn cẩm nang bán trú/Thông tư 27 kèm điểm hybridScore
    end
    RAG->>PII: mask(câu hỏi + ngữ cảnh, sensitiveNames)
    PII-->>RAG: Prompt đã ẩn danh ([HS_1], [SDT_n], [CCCD_n], [EMAIL_n])
    RAG->>LLM: Gửi prompt theo Persona vai trò (retry/fallback tự động)
    LLM-->>RAG: Câu trả lời Markdown tiếng Việt kèm mã trích dẫn [1], [2]
    RAG->>PII: unmask(câu trả lời — chỉ khôi phục tên [HS_1])
    PII-->>RAG: Văn bản phản hồi hoàn chỉnh
    RAG->>Audit: Ghi AuditLog (action = ASK_RAG)
    RAG-->>UI: Trả answer, citations[], toolsUsed[], piiMaskedCount
    UI-->>User: Hiển thị thẻ RagAnswerRenderer, badge nguồn bấm được & nút Sao chép
```

*Hình 3.5: Biểu đồ Tuần tự luồng Hỏi đáp Classo AI RAG phân tầng theo vai trò, che giấu PII và gọi công cụ.*

```mermaid
sequenceDiagram
    autonumber
    participant Cam as Camera IP / Video CCTV
    participant S1 as Classo-Vision Tầng 1 (YOLO11s-pose + BoT-SORT)
    participant S2 as Classo-Vision Tầng 2 (Gemini Vision)
    participant API as Classo-Backend (/api/v1/cameras/ai-events)
    participant DB as PostgreSQL (camera_alert_events & audit_logs)
    participant BGH as Web BGH (/admin/cameras)

    Cam->>S1: Đọc khung hình liên tục (Queue maxsize=1 chống trễ)
    S1->>S1: Ước lượng 17 khớp xương + torso_scale + vy_head + Blur mặt 5 khớp đầu (NĐ 13)
    alt Vượt ngưỡng động học >= 0.35s trong cửa sổ 1.0s
        S1->>S1: Cắt clip 1.5s pre/post + chụp ảnh đỉnh điểm (event_peak.jpg)
        S1->>S2: Ghép Contact Sheet 3x2 (6 frame đã làm mờ mặt) gửi xác minh
        S2-->>S1: JSON {is_incident, category, severity, reason_vi}
        S1->>API: POST /api/v1/cameras/ai-events (Header X-Vision-Secret)
        API->>DB: Lưu CameraAlertEvent + Ghi AuditLog (CAMERA_AI_ALERT)
        API-->>BGH: Phát sự kiện Socket.io camera:alert realtime
        BGH-->>API: BGH xem ảnh đỉnh điểm & clip -> PATCH /alerts/:id/review (CONFIRMED / FALSE_ALARM)
    end
```

*Hình 3.5b: Biểu đồ Tuần tự luồng Giám sát An toàn Học đường AI 2 Tầng (`Classo-Vision` ⇄ `Classo-Backend`).*

### 3.1.5 Thiết kế RESTful API và Sự kiện WebSocket

Toàn bộ giao tiếp giữa máy khách (Web/Mobile/Edge AI) và dịch vụ hậu đài tuân thủ chuẩn RESTful với tiền tố `/api/v1` và được tài liệu hóa tự động bằng Swagger tại `/api/docs`. **Bảng 3.1.5.1** tổng hợp **25 bộ điều khiển (135 điểm cuối REST)** và **Bảng 3.1.5.2** liệt kê các sự kiện WebSocket trên không gian tên `/realtime`.

#### Bảng 3.1.5.1: Tổng hợp các nhóm điểm cuối RESTful API (tiền tố `/api/v1` — 135 điểm cuối)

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
| `/notifications` | 12 | `POST /`, `GET /recipients`, `GET /inbox`, `GET /sent`, `PATCH /:id/acknowledge`, `GET /:id/receipts`, `POST /:id/remind`, `POST/DELETE/GET /devices/*` | `SCHOOL_ADMIN`/`TEACHER` (gửi/đối soát đọc), Mọi vai trò (nhận & xác nhận) |
| `/feed` & `/chat` | 9 | CRUD bài viết/thích/bình luận `/feed/*` (5); phòng chat, gửi/đọc tin `/chat/rooms/*` (4) | Mọi vai trò (theo phạm vi trường & phòng) |
| `/audit-logs` | 1 | `GET /` (lọc theo hành động, tìm kiếm, phân trang) | `SCHOOL_ADMIN` |
| `/rag` | 8 | `POST /ask`, `GET /digest`, `GET /search`, `GET/POST/DELETE /documents`, `POST /documents/upload`, `POST /reindex-school` | Mọi vai trò (`/ask`, `/digest`), `SCHOOL_ADMIN` (quản trị 18 bộ tài liệu) |
| `/cameras` | 12 | CRUD camera, `POST /seed-defaults`, `POST /:id/ping`, `POST /:id/access-session`, `POST /ai-events`, `POST /ai-events/simulate`, `GET /alerts`, `PATCH /alerts/:id/review`, `GET /audit-logs` | `SCHOOL_ADMIN` (quản trị), `TEACHER`/`PARENT` (xem đúng quyền), `STUDENT` bị chặn `403` |
| `/consents` | 7 | CRUD phiếu đồng ý điện tử, ký xác nhận (`APPROVED`/`DECLINED`), thống kê chưa phản hồi & nhắc lại | `SCHOOL_ADMIN`/`TEACHER` (tạo/theo dõi), `PARENT` (ký xác nhận) |
| `/tuition` | 5 | Phát hành hóa đơn theo lớp, sinh mã VietQR động, `POST /webhook/:provider` (SePay/payOS/Casso), `PATCH /invoices/:id/verify-payment` | `SCHOOL_ADMIN` (phát hành/duyệt), `PARENT` (chỉ xem & quét VietQR), Webhook ngân hàng |
| `/medications` | 5 | Nộp phiếu dặn thuốc (bắt buộc ảnh đơn), Y tế trường duyệt, ghi nhận từng cữ uống thuốc (`MedicationLog`) | `PARENT` (nộp/xem), `SCHOOL_NURSE`/`SCHOOL_ADMIN` (duyệt), `SCHOOL_NURSE`/`TEACHER` (ghi cữ uống) |
| `/parent` (`parent-portal`) | 4 | `GET /today` (Action Center), `GET /weekly-digest`, `GET /timetable`, `GET /teacher/checklist` | `PARENT`, `TEACHER` |
| `/meals` | 7 | Báo cắt cơm trước 08:00, hủy cắt cơm, tổng hợp danh sách cắt cơm theo lớp/trường cho bếp bán trú, cập nhật hồ sơ dị ứng thực phẩm | `PARENT` (báo cắt cơm/dị ứng), `SCHOOL_ADMIN`/`TEACHER` (chốt suất ăn) |
| `/health` | 1 | `GET /` (kiểm tra trạng thái API & PostgreSQL) | Công khai |

#### Bảng 3.1.5.2: Danh mục sự kiện thời gian thực WebSocket (namespace `/realtime`)

| Tên sự kiện | Hướng truyền | Phạm vi phòng (Room) | Ý nghĩa nghiệp vụ |
|---|---|---|---|
| `joinClass` / `joinChatRoom` | Client → Server | `school:{id}:class:{id}`, `chat:{roomKey}` | Đăng ký lắng nghe sự kiện theo lớp hoặc phòng trò chuyện |
| `attendance:alert` | Server → Client | `user:{parentId}` | Cảnh báo tức thì tới phụ huynh khi học sinh vắng hoặc đi muộn |
| `leave:submitted` / `leave:reviewed` | Server → Client | `user:{teacherId}` / `user:{parentId}` | Cập nhật trạng thái đơn xin nghỉ học ngay khi nộp hoặc duyệt |
| `notification:new` | Server → Client | `school:{id}` / `class:{id}` / `user:{id}` | Đẩy thông báo phân cấp mới vào hộp thư và chuông thông báo |
| `feed:new` | Server → Client | `school:{id}` | Cập nhật bài đăng mới trên bảng tin trường học |
| `chat:message` / `chat:typing` | Hai chiều | `chat:{roomKey}` | Truyền tải tin nhắn trò chuyện và trạng thái đang nhập |
| `camera:alert` | Server → Client | `school:{id}` | Cảnh báo an ninh AI 2 tầng tức thì từ `Classo-Vision` lên Live Wall `/admin/cameras` |

---

## 3.2 Cài đặt, môi trường triển khai và kết quả kiểm thử tự động

### 3.2.1 Môi trường phát triển và quy trình khởi chạy

Hệ thống được phát triển và kiểm chứng trên môi trường Windows/Linux với các phiên bản công cụ sau:

- **Hạ tầng dữ liệu (`Classo-Infra/docker-compose.yml`):** Docker Desktop vận hành 03 container gồm `pgvector/pgvector:pg16` (cổng `5433:5432`), `redis:7-alpine` bật chế độ lưu bền vững `--appendonly yes` (cổng `6379:6379`) và `adminer:latest` (cổng `8082:8080`). Khởi chạy bằng lệnh `pnpm infra:up`.
- **Backend (`Classo-Backend`):** Node.js 20+, `pnpm`, chạy `npx prisma migrate deploy` để áp dụng đầy đủ **07 bản di trú CSDL (34 bảng + `pgvector`)**, chạy `npx prisma db seed` để nạp dữ liệu chuẩn Cấp 1 của **Trường Tiểu học Kim Đồng (`TH-KD`, Khối 1–5, 32 học sinh, 6 lớp `1A1`–`5A2`, 11 CBGV + Y tế trường `SCHOOL_NURSE`, 27 phụ huynh với 5 gia đình 2 con)**, sau đó khởi động máy chủ qua `pnpm dev:backend` (cổng `4100`, Swagger tại `/api/docs`).
- **Frontend Web (`Classo-Frontend`):** Khởi động ứng dụng Next.js 14 bằng `pnpm dev:frontend` (lắng nghe tại cổng `3100`, gồm **38 trang**).
- **Dịch vụ AI Vision (`Classo-Vision`):** Python 3.12 + PyTorch CUDA (`NVIDIA GeForce RTX 3050`), `ultralytics` (`YOLO11s-pose`), `BoT-SORT`, `FastAPI` (`uvicorn worker:app --port 8100`) và Notebook Google Colab (`Classo_Vision_Colab.ipynb`).
- **Mobile App (`Classo-Mobile`):** Flutter SDK (`>=3.22.0`) và Android Studio; chạy `flutter pub get`, kiểm thử bằng `flutter test` và chạy trên máy ảo Android/thiết bị thật bằng `flutter run`.

### 3.2.2 Kiến trúc đóng gói Production bằng Docker và Nginx

Để sẵn sàng triển khai thử nghiệm thực tế (Pilot) tại trường học, em đã cấu hình bộ đóng gói sản xuất trong `Classo-Infra/docker-compose.prod.yml` và `Classo-Infra/nginx/classo.conf`:

- **Đóng gói Multi-stage không chạy quyền `root`:** Cả `Classo-Backend/Dockerfile` (tự động chạy `prisma migrate deploy` trước khi khởi động và kiểm tra sức khỏe qua `GET /api/v1/health`) và `Classo-Frontend/Dockerfile` (chế độ `NEXT_OUTPUT=standalone` tối ưu dung lượng ảnh Docker) đều sử dụng người dùng không đặc quyền.
- **Cô lập mạng nội bộ và Nginx Reverse Proxy:** 05 container (`postgres`, `redis`, `backend`, `frontend`, `nginx`) vận hành trong mạng nội bộ Docker; chỉ cổng HTTP/HTTPS của Nginx được mở ra ngoài. Nginx đảm nhiệm định tuyến `/api/` về Backend, hỗ trợ nâng cấp giao thức WebSocket (`Upgrade`, `Connection "upgrade"`) cho `/socket.io/`, nén Gzip và chèn các tiêu đề bảo mật HTTP. Cấu hình đã được kiểm chứng hợp lệ bằng lệnh `docker compose config --quiet` (mã thoát `0`).

### 3.2.3 Kết quả kiểm thử tự động và kiểm toán bảo mật

Toàn bộ các phân hệ nghiệp vụ cốt lõi, cơ chế cách ly đa trường và bảo mật trẻ em đã được kiểm chứng thông qua ba tầng kiểm thử tự động (kết quả thực đo trực tiếp từ mã nguồn, chi tiết tại `docs/04-SECURITY-AUDIT-REPORT.md`):

#### Bảng 3.2.3.1: Tổng hợp kết quả kiểm thử tự động toàn hệ thống Classo

| Thành phần | Công cụ kiểm thử | Phạm vi kiểm thử chính | Kết quả thực tế |
|---|---|---|---|
| **Backend Unit & Security** (`Classo-Backend`) | Jest (`ts-jest`) | 14 bộ kiểm thử (`students-excel`, `attendance`, `leave-requests`, `grades`, `audit`, `notifications`, `feed`, `timetable`, `chat`, `learning`, `rag`, `cameras`, `parent-modules`, `tenant-isolation`) | **14/14 suites – 59/59 tests PASS**, `nest build` PASS (0 lỗi) |
| **Cách ly Đa trường & Bảo mật** | `tenant-isolation.spec.ts`, `cameras.service.spec.ts` | Kiểm chứng `RateLimitGuard` (429), `RolesGuard` (403), chặn đọc chéo `schoolId`, chặn phụ huynh xem đơn/camera lớp khác hoặc giờ ngủ trưa bán trú, chặn `STUDENT` xem camera, chặn rò rỉ tài liệu RAG liên vai trò | **PASS 100%** |
| **Frontend Build & E2E** (`Classo-Frontend`) | Next.js Build + Playwright | Kiểm tra biên dịch tĩnh **38 trang** (gồm `/admin/cameras`, `/admin/tuition`, `/admin/meals`, `/admin/consents`, `/admin/medications`, `/parent/weekly-digest`, `/parent/meals`, `/parent/timetable`, `/parent/consents`, `/parent/tuition`, `/parent/medications`, `/teacher/checklist`, `/teacher/meals`, `/teacher/consents`, `/teacher/medications`) và 03 kịch bản E2E | **38/38 pages build PASS** (0 lỗi TS/ESLint); 03 kịch bản Playwright sẵn sàng |
| **AI Vision 2 Tầng** (`Classo-Vision`) | PyTorch CUDA (RTX 3050) + AIRTLab CCTV | Chạy suy luận `YOLO11s-pose + BoT-SORT + Face Blur NĐ 13` trên 05 clip CCTV thật (`cam_alert_pushing.mp4` & `cam_normal_1..4.mp4`) | Bắt chuẩn **1/1 sự cố xô xát** (`v=5.25 scales/s`, `IoU=0.233`), **0 báo nhầm** trên 4 clip thường |
| **Mobile App** (`Classo-Mobile`) | `flutter test` | 04 tệp kiểm thử (`app_smoke_test`, `auth_repository_test` cho đủ 4 vai trò, `offline_cache_service_test`, `portal_repository_test`) | **6/6 tests PASS** |

---

## 3.3 Giao diện và kết quả thực nghiệm theo từng chức năng

Hệ thống đã được cài đặt, kết nối đồng bộ dữ liệu thực trên PostgreSQL 16 và chạy thử nghiệm xuyên suốt bốn nhóm vai trò trên cả Web và Mobile. Dưới đây là mô tả kết quả thực nghiệm cùng vị trí ảnh chụp minh họa cho từng phân hệ:

### 3.3.1 Chức năng Đăng nhập và Phân luồng vai trò (`/login`)

Trang đăng nhập (`Classo-Frontend/src/app/login/page.tsx`) hỗ trợ xác thực bằng số điện thoại/email và mật khẩu qua `POST /api/v1/auth/login`, đi kèm cơ chế chống dò mật khẩu `RateLimitGuard` (tối đa 15 lần/phút/IP). Sau khi nhận JWT, hệ thống tự động giải mã vai trò để điều hướng đúng cổng làm việc (`/admin`, `/teacher/attendance`, `/parent`, `/student`).

> **[Chèn Hình 3.6: Giao diện trang Đăng nhập hệ thống Classo (`/login`)]**  
> *Hướng dẫn chụp:* Mở `http://localhost:3100/login`, chụp toàn màn hình khung đăng nhập hiển thị logo Classo, ô nhập tài khoản/mật khẩu và thông tin trường học.

### 3.3.2 Phân hệ Ban Giám Hiệu: Tổng quan, Học vụ và Import Excel (`/admin/*`)

Phân hệ quản trị dành cho Ban Giám Hiệu gồm thanh điều hướng bên trái (`AdminSidebarNav`) và bộ trang quản lý đầy đủ dữ liệu học vụ kết nối trực tiếp PostgreSQL:

- **Trang Tổng quan (`/admin`):** Hiển thị các chỉ số KPI thực tế (tổng số học sinh, giáo viên, lớp học, tỷ lệ chuyên cần, đơn nghỉ chờ duyệt) lấy từ `GET /api/v1/schools/dashboard`.
- **Quản lý Lớp học (`/admin/classes`), Giáo viên & Phân công (`/admin/teachers`), Hồ sơ Học sinh (`/admin/students`) và Cài đặt (`/admin/settings`):** Cho phép lọc theo khối/lớp, thêm/sửa/xóa lớp học, phân công giáo viên chủ nhiệm và ma trận giáo viên bộ môn, liên kết tài khoản phụ huynh – học sinh và cấu hình niên khóa/học kỳ hiện hành.
- **Nhập/Xuất Excel hàng loạt (`/admin/students/import`):** Cho phép tải tệp mẫu `.xlsx`, kéo thả tải lên, xem trước và tô đỏ các dòng dữ liệu lỗi nhờ xác thực Zod trước khi lưu, đồng thời theo dõi thanh tiến trình hàng đợi BullMQ khi nhập trên 100 học sinh.
- **Quản lý Thời khóa biểu & Lịch thi (`/admin/timetable`):** Cung cấp lưới thời khóa biểu tuần chỉnh sửa trực tiếp từng tiết học có kiểm tra trùng tiết, cùng bảng quản lý lịch thi đồng bộ sang cổng Học sinh và Phụ huynh.
- **Khóa sổ điểm, Thống kê học lực & Nhật ký kiểm toán (`/admin/audit`):** Cho phép Ban Giám Hiệu khóa/mở khóa cổng nhập điểm theo học kỳ, quan sát biểu đồ tỷ lệ học lực (Giỏi/Khá/Trung bình/Yếu) từng lớp và tra cứu toàn bộ nhật ký `AuditLog` có bộ lọc hành động.

> **[Chèn Hình 3.7: Giao diện Bảng điều khiển Tổng quan Ban Giám Hiệu (`/admin`)]**  
> *Hướng dẫn chụp:* Đăng nhập tài khoản `SCHOOL_ADMIN`, mở `/admin`, chụp toàn trang hiển thị Sidebar, chọn học kỳ ở Header và các thẻ KPI thống kê toàn trường.

> **[Chèn Hình 3.8: Giao diện Quản lý Lớp học, Giáo viên và Hồ sơ Học sinh (`/admin/classes` hoặc `/admin/students`)]**  
> *Hướng dẫn chụp:* Mở `/admin/students`, chụp bảng danh sách học sinh kèm bộ lọc lớp, liên kết phụ huynh và hai nút `Import Excel` / `Export Excel`.

> **[Chèn Hình 3.9: Giao diện Nhập danh sách học sinh từ Excel có kiểm tra lỗi (`/admin/students/import`)]**  
> *Hướng dẫn chụp:* Mở `/admin/students/import`, tải lên tệp mẫu `.xlsx` để hiển thị bảng xem trước (Preview) và trạng thái hợp lệ/lỗi từng dòng.

> **[Chèn Hình 3.10: Giao diện Quản lý Thời khóa biểu và Lịch thi (`/admin/timetable`)]**  
> *Hướng dẫn chụp:* Mở `/admin/timetable`, chọn lớp `10A1` để hiển thị đầy đủ lưới thời khóa biểu Thứ 2 – Thứ 6 và danh sách lịch thi học kỳ.

> **[Chèn Hình 3.11: Giao diện Khóa sổ điểm, Thống kê học lực và Nhật ký Kiểm toán (`/admin/audit`)]**  
> *Hướng dẫn chụp:* Mở `/admin/audit`, chụp khu vực thẻ khóa/mở khóa HK1/HK2, biểu đồ phân bố học lực theo lớp và bảng tra cứu Nhật ký Kiểm toán (`UPDATE_GRADE`, `APPROVE_LEAVE`...).

### 3.3.3 Quản trị Kho tri thức Classo AI RAG (`/admin/rag`)

Trang quản trị kho tri thức (`Classo-Frontend/src/app/admin/rag/page.tsx`) cung cấp ba thẻ chức năng chuyên biệt: (1) quản lý kho tài liệu quy chế (hiện nạp sẵn 07 bộ tài liệu mẫu và hỗ trợ tải lên tệp `.txt`/`.docx` kèm chọn phạm vi `ALL_SCHOOL`/`GRADE`/`CLASS`), (2) giao diện kiểm thử hỏi đáp AI hiển thị câu trả lời, danh sách nguồn trích dẫn `[1], [2]` và bộ đếm số thực thể PII đã che giấu, (3) công cụ kiểm thử tìm kiếm lai hiển thị tách bạch `vectorScore`, `ftsScore` và `hybridScore`.

> **[Chèn Hình 3.12: Giao diện Quản trị Kho tri thức và Kiểm thử Classo AI RAG (`/admin/rag`)]**  
> *Hướng dẫn chụp:* Mở `/admin/rag`, chụp danh sách 07 tài liệu quy chế đã ở trạng thái `READY` cùng khung kiểm thử hỏi đáp AI có hiển thị nguồn trích dẫn và bộ đếm PII.

### 3.3.4 Phân hệ Giáo viên: Điểm danh 1-chạm, Duyệt đơn nghỉ và Sổ điểm Zero-Lag (`/teacher/*`)

Phân hệ Giáo viên (`TeacherSidebarNav` tích hợp huy hiệu đếm số đơn nghỉ chờ duyệt và thông báo chưa đọc) tập trung tối ưu tốc độ thao tác hằng ngày:

- **Điểm danh 1-chạm (`/teacher/attendance`):** Giáo viên chọn lớp và ngày, chuyển nhanh 04 trạng thái (*Có mặt*, *Vắng có phép*, *Vắng không phép*, *Đi muộn*) hoặc bấm *“Đánh dấu tất cả Có mặt”*. Các học sinh đã có đơn xin nghỉ được duyệt trong ngày sẽ tự động hiển thị trạng thái nghỉ có phép.
- **Hộp thư Đơn xin nghỉ học (`/teacher/leave-requests`):** Hiển thị danh sách đơn do phụ huynh gửi kèm ảnh minh chứng; khi giáo viên bấm *Phê duyệt*, hệ thống tự động đồng bộ sang bảng điểm danh và gửi thông báo ngược về phụ huynh.
- **Sổ điểm điện tử Excel-like & Giao bài tập (`/teacher/grades`):** Cho phép điều hướng ô nhập điểm bằng phím mũi tên và phím `Enter`, hỗ trợ nhập điểm kiểm tra định kỳ nguyên và lời nhận xét theo Thông tư 27/2020/TT-BGDĐT [2], bắt buộc nhập lý do chỉnh sửa khi thay đổi điểm đã lưu (ghi `AuditLog`), tự động vô hiệu hóa chỉnh sửa khi Ban Giám Hiệu đã khóa sổ kỳ học, đồng thời tích hợp khu vực giao bài tập về nhà cho lớp.

> **[Chèn Hình 3.13: Giao diện Điểm danh 1-chạm của Giáo viên (`/teacher/attendance`)]**  
> *Hướng dẫn chụp:* Đăng nhập tài khoản `TEACHER`, mở `/teacher/attendance`, chụp danh sách học sinh lớp `10A1` với 04 nút trạng thái màu sắc trực quan và thanh KPI chuyên cần phía trên.

> **[Chèn Hình 3.14: Giao diện Hộp thư Phê duyệt Đơn xin nghỉ học (`/teacher/leave-requests`)]**  
> *Hướng dẫn chụp:* Mở `/teacher/leave-requests`, chụp danh sách đơn chờ duyệt/đã duyệt kèm nút Phê duyệt, Từ chối và xem minh chứng.

> **[Chèn Hình 3.15: Giao diện Sổ điểm điện tử Zero-Lag và Giao bài tập (`/teacher/grades`)]**  
> *Hướng dẫn chụp:* Mở `/teacher/grades`, chụp bảng nhập điểm đầy đủ 05 cột (`Miệng`, `15p`, `45p`, `Giữa kỳ`, `Cuối kỳ`), cột ĐTB tự tính, xếp loại và ô nhập lý do sửa điểm.

### 3.3.5 Phân hệ Phụ huynh và Trợ lý AI (`/parent/*`)

Cổng Phụ huynh được thiết kế theo phong cách thẻ trực quan, dễ đọc trên cả máy tính lẫn điện thoại:

- **Trang Tổng quan (`/parent`) & Bảng điểm con (`/parent/grades`):** Hiển thị trạng thái chuyên cần hôm nay, lịch sử chuyên cần, danh sách điểm chi tiết từng môn kèm nhận xét của giáo viên và danh hiệu học lực động.
- **Nộp đơn xin nghỉ học (`/parent/leave-requests`) & Hộp thư (`/parent/notifications`):** Hỗ trợ chọn khoảng ngày nghỉ, chọn nhanh lý do, tải ảnh minh chứng và theo dõi lịch sử phê duyệt.
- **Trợ lý AI Phụ huynh (`ClassoAiAssistant`):** Tích hợp trực tiếp trên trang `/parent` kèm thẻ tóm tắt *“Hôm nay bạn bỏ lỡ gì?”* (`/rag/digest`), câu hỏi gợi ý nhanh, huy hiệu công cụ đã gọi (`getChildGrades`, `getChildAttendance`...) và nguồn trích dẫn quy chế.

> **[Chèn Hình 3.16: Giao diện Cổng Phụ huynh và Trợ lý AI Classo (`/parent`)]**  
> *Hướng dẫn chụp:* Đăng nhập tài khoản `PARENT`, mở `/parent`, chụp widget chuyên cần hôm nay, thẻ tóm tắt và khung trò chuyện Trợ lý AI đang trả lời câu hỏi về điểm số hoặc quy chế kèm trích dẫn nguồn.

> **[Chèn Hình 3.17: Giao diện Bảng điểm con và Nộp đơn xin nghỉ học (`/parent/grades` hoặc `/parent/leave-requests`)]**  
> *Hướng dẫn chụp:* Mở `/parent/grades` (hoặc `/parent/leave-requests`), chụp chi tiết bảng điểm từng môn của con cùng nhận xét giáo viên.

### 3.3.6 Phân hệ Học sinh (`/student`)

Trang cổng Học sinh (`Classo-Frontend/src/app/student/page.tsx`) tích hợp trọn vẹn các thông tin phục vụ học tập trên một màn hình thống nhất: thời khóa biểu tuần Thứ 2 – Thứ 6, bảng điểm riêng tư đủ 05 cột điểm (bảo đảm học sinh không xem được điểm của bạn khác), danh sách bài tập về nhà có ô tích đánh dấu hoàn thành đồng bộ PostgreSQL, lịch thi học kỳ, thông báo và trợ lý AI học sinh.

> **[Chèn Hình 3.18: Giao diện Cổng Học sinh (`/student`)]**  
> *Hướng dẫn chụp:* Đăng nhập tài khoản `STUDENT`, mở `/student`, chụp thời khóa biểu tuần, bảng điểm cá nhân, danh sách bài tập về nhà (có ô tích hoàn thành) và lịch thi.

### 3.3.7 Giao tiếp thời gian thực: Bảng tin trường học và Chat (`/feed`, `/chat`)

Hai trang dùng chung cho cả bốn nhóm người dùng kết nối trực tiếp `Socket.io` tại `/realtime`:

- **Bảng tin trường học (`/feed`):** Cho phép Ban Giám Hiệu và Giáo viên đăng/ghim thông báo sự kiện, hoạt động ngoại khóa; Phụ huynh và Học sinh tương tác thích bài viết và bình luận theo thời gian thực.
- **Nhắn tin thời gian thực (`/chat`):** Giao diện hai cột gồm danh sách phòng Chat lớp học (`class:<id>`) và Chat 1-1 riêng tư giữa giáo viên với phụ huynh (`dm:<u1>_<u2>`), hỗ trợ tìm kiếm phòng, hiển thị tin nhắn tức thì và đánh dấu đã đọc.

> **[Chèn Hình 3.19: Giao diện Bảng tin trường học (`/feed`)]**  
> *Hướng dẫn chụp:* Mở `/feed`, chụp danh sách bài viết gồm bài ghim nổi bật, bộ lọc chủ đề, số lượt thích và khung bình luận.

> **[Chèn Hình 3.20: Giao diện Nhắn tin thời gian thực lớp học và 1-1 (`/chat`)]**  
> *Hướng dẫn chụp:* Mở `/chat`, chụp bố cục 2 cột hiển thị danh sách phòng chat bên trái và luồng tin nhắn bong bóng giữa giáo viên với phụ huynh bên phải.

### 3.3.8 Ứng dụng di động Flutter (`Classo-Mobile`)

Ứng dụng di động Flutter đồng bộ hoàn toàn thiết kế Material 3 với hệ thống màu `Classo Tokens` và kết nối trực tiếp API thực của `Classo-Backend`. Thanh điều hướng dưới cùng (`AppShellScaffold`) tự động điều chỉnh theo 04 vai trò đăng nhập, hỗ trợ đầy đủ các màn hình: Đăng nhập (`LoginView`), Trang chủ (`HomeShellView`), Bảng điểm / Phân công / Học lực (`GradesView`), Đơn xin nghỉ học (`LeaveRequestsView`), Bảng tin (`FeedView`), Nhắn tin (`ChatView`), Trợ lý AI (`AiAssistantView`), Thông báo (`NotificationsView`) và Tài khoản (`ProfileView` với công tắc cấu hình 04 kênh Push Notification và xóa bộ nhớ đệm ngoại tuyến `OfflineCacheService`).

> **[Chèn Hình 3.21: Giao diện Ứng dụng di động Flutter – Đăng nhập, Trang chủ và Bảng điểm (`Classo-Mobile`)]**  
> *Hướng dẫn chụp:* Chụp ghép 2–3 màn hình trên máy ảo Android/điện thoại gồm `LoginView`, `HomeShellView` (Phụ huynh/Học sinh) và `GradesView`.

> **[Chèn Hình 3.22: Giao diện Ứng dụng di động Flutter – Trợ lý AI, Đơn nghỉ học và Cài đặt Offline/Push (`Classo-Mobile`)]**  
> *Hướng dẫn chụp:* Chụp ghép 2–3 màn hình gồm `AiAssistantView`, `LeaveRequestsView` và `ProfileView` hiển thị cài đặt thông báo đẩy và trạng thái bộ nhớ đệm ngoại tuyến.

### 3.3.9 Quản lý Camera Lớp học & Giám sát An toàn AI 2 Tầng (`/admin/cameras` & `/parent`)

Phân hệ Camera Lớp học kết hợp dịch vụ Python `Classo-Vision` (YOLO11s-pose + BoT-SORT + làm mờ mặt 5 khớp đầu NĐ 13 + Gemini Vision Tầng 2) cho phép Ban Giám Hiệu giám sát đồng thời 09 camera (6 lớp `1A1`–`5A2`, Cổng Chính, Bếp ăn bán trú và Sân chơi) trên **Live Wall 2×2/3×3**, tinh chỉnh ngưỡng động học (`ARM_SPEED_THR`, `PAIR_DIST_THR`, `MIN_HIT_SEC`) theo từng khu vực, bật/tắt 1-chạm quyền xem cho Phụ huynh theo khung giờ học (tự ẩn giờ ngủ trưa) và xử lý tức thì các cảnh báo sự cố kèm **ảnh chụp khoảnh khắc đỉnh điểm** (`playground_fight_peak.jpg`) + **clip bằng chứng 1.5s trước → 1.5s sau**.

> **[Chèn Hình 3.23: Giao diện Trung tâm Camera Lớp học Live Wall 3×3 có khung xương YOLO11-pose & Watermark NĐ 13 (`/admin/cameras`)]**  
> *Hướng dẫn chụp:* Mở `http://localhost:3100/admin/cameras` bằng tài khoản Hiệu trưởng (`0900000002`), chụp lưới 9 camera đang phát video CCTV có vẽ khung xương và làm mờ khuôn mặt.

> **[Chèn Hình 3.24: Hộp thư Cảnh báo AI 2 Tầng hiển thị Ảnh chụp khoảnh khắc xô xát và Clip bằng chứng (`/admin/cameras`)]**  
> *Hướng dẫn chụp:* Chuyển sang tab "Hộp thư Cảnh báo AI 2 tầng", chụp thẻ sự cố Sân chơi kèm ảnh chụp đỉnh điểm (`v=5.25 scales/s`) và trình phát clip bằng chứng.

### 3.3.10 Các Phân hệ Mở rộng Cổng Phụ huynh, Y tế Học đường & Học phí VietQR (`/parent/*`, `/admin/tuition`, `/teacher/medications`)

Đáp ứng thực tế vận hành trường Tiểu học bán trú, hệ thống bổ sung hoàn chỉnh 05 phân hệ liên kết trực tiếp giữa Phụ huynh, GVCN, Y tế trường (`SCHOOL_NURSE`) và Kế toán/BGH:
- **Trung tâm Việc cần làm hôm nay (`/parent`) & Tóm tắt tuần (`/parent/weekly-digest`):** Gom gọn chuyên cần, bài tập sắp hạn, điểm mới, hóa đơn chưa thanh toán, phiếu đồng ý và lịch uống thuốc của từng bé.
- **Xác nhận đã đọc thông báo quan trọng (`/parent/notifications`):** Theo dõi tỷ lệ phụ huynh đã xác nhận (`notification_acknowledgements`) và gửi nhắc lại 1-chạm.
- **Phiếu đồng ý điện tử (`/parent/consents`, `/teacher/consents`):** Phụ huynh ký đồng ý/từ chối tham quan, khám sức khỏe định kỳ có lưu IP và `AuditLog`.
- **Học phí & Bán trú đối soát VietQR (`/parent/tuition`, `/admin/tuition`):** Sinh mã VietQR động theo mã hóa đơn; tuyệt đối cấm phụ huynh tự bấm xác nhận đã đóng, chỉ chuyển trạng thái `PAID` qua Webhook ngân hàng (`SePay`/`payOS`/`Casso`, chống trùng theo `externalTxId`) hoặc Kế toán đối soát.
- **Phiếu dặn uống thuốc bán trú 3 Đúng (`/parent/medications`, `/teacher/medications`):** Phụ huynh bắt buộc tải ảnh đơn thuốc bác sĩ; Y tế trường (`0900000006`) duyệt và ghi nhật ký từng cữ uống (`medication_logs`) báo tức thì về gia đình.

> **[Chèn Hình 3.25: Giao diện Cổng Phụ huynh mở rộng – Phiếu đồng ý, Học phí VietQR và Dặn uống thuốc (`/parent/tuition`, `/parent/medications`)]**  
> *Hướng dẫn chụp:* Chụp ghép giao diện hóa đơn VietQR (`/parent/tuition`) và phiếu dặn thuốc có duyệt Y tế trường (`/parent/medications`).
