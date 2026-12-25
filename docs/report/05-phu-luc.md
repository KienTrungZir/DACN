# PHỤ LỤC A. TỪ ĐIỂN DỮ LIỆU CHI TIẾT CƠ SỞ DỮ LIỆU CLASSO (34 BẢNG)

Phụ lục này trình bày đặc tả chi tiết toàn bộ **34 bảng dữ liệu** được triển khai trên PostgreSQL 16 (`pgvector`) trong tệp `Classo-Backend/prisma/schema.prisma`, sử dụng bộ dữ liệu thực nghiệm chuẩn của **Trường Tiểu học Kim Đồng (`TH-KD`, Số 15 Phố Kim Đồng, Giáp Bát, Hoàng Mai, Hà Nội – Khối 1–5, 06 lớp `1A1`–`5A2`)**.

#### Bảng A.1: Bảng `schools` (Trường học – Tenant gốc)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh trường học |
| `code` | `VARCHAR` | Unique, NOT NULL | Mã trường duy nhất (VD: `TH-KD` – Trường Tiểu học Kim Đồng) |
| `name` | `VARCHAR` | NOT NULL | Tên đầy đủ của trường học |
| `address` | `VARCHAR` | Nullable | Địa chỉ trụ sở (VD: Số 15 Phố Kim Đồng, Giáp Bát, Hoàng Mai, Hà Nội) |
| `phone` / `email` | `VARCHAR` | Nullable | Số điện thoại và email liên hệ chính thức của nhà trường |
| `logo_url` | `VARCHAR` | Nullable | Đường dẫn ảnh biểu trưng (logo) |
| `settings` | `JSONB` | Default `{}` | Cấu hình động theo trường (`lockedSemesters`, `timetables`) |
| `status` | `SchoolStatus` | Default `ACTIVE` | Trạng thái hoạt động (`ACTIVE`, `INACTIVE`, `SUSPENDED`) |
| `created_at` / `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm khởi tạo và cập nhật gần nhất |

#### Bảng A.2: Bảng `users` (Người dùng hệ thống)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh người dùng |
| `phone` | `VARCHAR` | Unique, NOT NULL | Số điện thoại đăng nhập (VD: `0900000002` – Hiệu trưởng Nguyễn Thị Lan Hương) |
| `email` | `VARCHAR` | Unique, Nullable | Địa chỉ email đăng nhập |
| `password_hash` | `VARCHAR` | NOT NULL | Mật khẩu đã băm bằng thuật toán Argon2 |
| `full_name` | `VARCHAR` | NOT NULL | Họ và tên đầy đủ |
| `avatar_url` / `gender` / `date_of_birth` | `VARCHAR` / `TIMESTAMP` | Nullable | Ảnh đại diện, giới tính và ngày sinh |
| `created_at` / `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm tạo tài khoản và cập nhật |

#### Bảng A.3: Bảng `user_school_roles` (Phân quyền người dùng theo trường)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi phân quyền |
| `user_id` | `UUID` | FK (`users`), Unique tổ hợp | Mã người dùng |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `role` | `Role` | Unique tổ hợp, NOT NULL | Vai trò (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `TEACHER`, `SCHOOL_NURSE`, `PARENT`, `STUDENT`) |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm gán quyền |

#### Bảng A.4: Bảng `academic_years` (Niên khóa)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh niên khóa |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `name` | `VARCHAR` | NOT NULL | Tên niên khóa (VD: `2026-2027`) |
| `start_date` / `end_date` | `TIMESTAMP` | NOT NULL | Ngày bắt đầu và kết thúc năm học |
| `is_current` | `BOOLEAN` | Default `false` | Đánh dấu niên khóa hiện hành |

#### Bảng A.5: Bảng `semesters` (Học kỳ)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh học kỳ |
| `academic_year_id` | `UUID` | FK (`academic_years`), NOT NULL | Mã niên khóa chứa học kỳ |
| `name` | `VARCHAR` | NOT NULL | Tên học kỳ (`Học kỳ 1`, `Học kỳ 2`) |
| `start_date` / `end_date` | `TIMESTAMP` | NOT NULL | Ngày bắt đầu và kết thúc học kỳ |
| `is_current` | `BOOLEAN` | Default `false` | Đánh dấu học kỳ đang hiện hành |

#### Bảng A.6: Bảng `teachers` (Hồ sơ giáo viên)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hồ sơ giáo viên |
| `user_id` | `UUID` | FK (`users`), Unique | Tài khoản đăng nhập của giáo viên |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `teacher_code` | `VARCHAR` | Unique tổ hợp, NOT NULL | Mã giáo viên duy nhất trong trường (VD: `GV001`) |
| `specialty_subject` | `VARCHAR` | Nullable | Môn chuyên môn (Giáo viên Tiểu học, Tiếng Anh, Tin học, Thể dục, Âm nhạc/Mỹ thuật) |
| `qualification` / `created_at` | `VARCHAR` / `TIMESTAMP` | Nullable / NOT NULL | Trình độ chuyên môn và thời điểm tạo hồ sơ |

#### Bảng A.7: Bảng `students` (Hồ sơ học sinh)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hồ sơ học sinh |
| `user_id` | `UUID` | FK (`users`), Unique, Nullable | Tài khoản đăng nhập của học sinh |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `student_code` | `VARCHAR` | Unique tổ hợp, NOT NULL | Mã học sinh duy nhất trong trường (VD: `KD26001`) |
| `full_name` / `date_of_birth` / `gender` | `VARCHAR` / `TIMESTAMP` | NOT NULL | Họ tên, ngày sinh và giới tính học sinh |
| `address` / `status` / `created_at` | `VARCHAR` / `TIMESTAMP` | Nullable / Default `STUDYING` | Địa chỉ cư trú, trạng thái học tập và thời điểm khởi tạo |

#### Bảng A.8: Bảng `parent_student_relations` (Quan hệ Phụ huynh – Học sinh)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh liên kết gia đình |
| `parent_id` | `UUID` | FK (`users`), Unique tổ hợp | Mã tài khoản phụ huynh |
| `student_id` | `UUID` | FK (`students`), Unique tổ hợp | Mã hồ sơ học sinh |
| `relationship` | `VARCHAR` | NOT NULL | Quan hệ (`Bố`, `Mẹ`, `Người giám hộ`) |
| `is_primary_contact` | `BOOLEAN` | Default `true` | Liên hệ chính nhận cảnh báo chuyên cần/y tế |

#### Bảng A.9: Bảng `classes` (Lớp học)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lớp học |
| `school_id` / `academic_year_id` | `UUID` | FK (`schools`, `academic_years`) | Mã trường học và niên khóa |
| `grade_level` | `INTEGER` | NOT NULL | Khối lớp Tiểu học (`1`, `2`, `3`, `4`, `5`) |
| `name` / `room_number` | `VARCHAR` | NOT NULL / Nullable | Tên lớp (`1A1`, `2A1`, `3A1`, `4A1`, `5A1`, `5A2`) và phòng học |
| `homeroom_teacher_id` | `UUID` | FK (`teachers`), Nullable | Mã giáo viên chủ nhiệm lớp |

#### Bảng A.10: Bảng `class_students` (Danh sách xếp lớp)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi xếp lớp |
| `class_id` / `student_id` | `UUID` | FK (`classes`, `students`), Unique tổ hợp | Mã lớp học và mã học sinh |
| `roll_number` | `INTEGER` | Nullable | Số thứ tự trong sổ gọi tên của lớp |

#### Bảng A.11: Bảng `subjects` (Danh mục môn học)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh môn học |
| `school_id` | `UUID` | FK (`schools`), Unique tổ hợp | Mã trường học |
| `name` / `code` | `VARCHAR` | NOT NULL / Unique tổ hợp | Tên môn học Tiểu học (`Toán`, `Tiếng Việt`, `Tiếng Anh`, `Tin học`, `Khoa học`...) và mã môn |
| `grade_level` | `INTEGER` | Unique tổ hợp, NOT NULL | Khối lớp áp dụng (`1`–`5`) |

#### Bảng A.12: Bảng `teacher_assignments` (Ma trận phân công giảng dạy)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phân công |
| `teacher_id` / `class_id` / `subject_id` | `UUID` | FK (`teachers`, `classes`, `subjects`), Unique tổ hợp | Phân công giáo viên phụ trách môn học tại lớp cụ thể |

#### Bảng A.13: Bảng `attendance_records` (Bản ghi điểm danh)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi điểm danh |
| `school_id` | `UUID` | FK (`schools`), NOT NULL | Mã trường học |
| `class_id` / `student_id` / `date` | `UUID` / `DATE` | FK, Unique tổ hợp | Lớp, học sinh và ngày điểm danh |
| `status` | `AttendanceStatus` | Default `PRESENT` | Trạng thái (`PRESENT`, `EXCUSED_ABSENCE`, `UNEXCUSED_ABSENCE`, `LATE`) |
| `reason` / `recorded_by` / `created_at` | `VARCHAR` / `UUID` / `TIMESTAMP` | Nullable / FK (`users`) | Ghi chú lý do, người điểm danh và thời điểm ghi nhận |

#### Bảng A.14: Bảng `leave_requests` (Đơn xin nghỉ học trực tuyến)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh đơn xin nghỉ |
| `school_id` / `student_id` | `UUID` | FK (`schools`, `students`), NOT NULL | Mã trường học và học sinh xin nghỉ |
| `from_date` / `to_date` | `DATE` | NOT NULL | Khoảng ngày xin nghỉ học |
| `reason` / `attachments` | `VARCHAR` / `JSONB` | NOT NULL / Default `[]` | Lý do xin nghỉ và danh sách ảnh minh chứng |
| `status` | `LeaveStatus` | Default `PENDING` | Trạng thái duyệt (`PENDING`, `APPROVED`, `REJECTED`) |
| `reviewed_by` / `reviewed_at` / `review_note` | `UUID` / `TIMESTAMP` / `VARCHAR` | FK (`users`), Nullable | Thông tin GVCN/BGH phê duyệt và lời nhắn phản hồi |

#### Bảng A.15: Bảng `grade_entries` (Bản ghi điểm đánh giá và nhận xét Thông tư 27)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi đánh giá |
| `school_id` / `student_id` / `subject_id` / `semester_id` | `UUID` | FK, NOT NULL | Trường học, học sinh, môn học và học kỳ |
| `assessment_type` | `AssessmentType` | NOT NULL | Loại đánh giá (`ORAL`, `MINUTE_15`, `MINUTE_45`, `MID_TERM`, `FINAL_TERM`) |
| `score` | `DECIMAL(4,2)` | Nullable | Điểm kiểm tra định kỳ thang 0–10 |
| `comment` | `VARCHAR` | Nullable | Nhận xét chi tiết năng lực – phẩm chất của giáo viên |
| `entered_by` / `created_at` / `updated_at` | `UUID` / `TIMESTAMP` | FK (`users`), NOT NULL | Giáo viên nhập liệu và dấu thời gian cập nhật |

#### Bảng A.16: Bảng `homeworks` (Bài tập về nhà)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bài tập |
| `school_id` / `class_id` / `subject_id` | `UUID` | FK, Index | Mã trường, lớp được giao và môn học |
| `title` / `description` / `due_date` | `VARCHAR` / `TEXT` / `TIMESTAMP` | NOT NULL / Nullable | Tiêu đề, yêu cầu chi tiết và hạn hoàn thành |
| `created_by` / `created_at` / `updated_at` | `UUID` / `TIMESTAMP` | FK (`users`), NOT NULL | Giáo viên giao bài và thời điểm cập nhật |

#### Bảng A.17: Bảng `homework_completions` (Trạng thái hoàn thành bài tập)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi hoàn thành |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `homework_id` / `student_id` | `UUID` | FK, Unique tổ hợp | Mã bài tập và mã học sinh đã hoàn thành |
| `completed_at` | `TIMESTAMP` | NOT NULL | Thời điểm học sinh đánh dấu hoàn thành |

#### Bảng A.18: Bảng `exam_schedules` (Lịch kiểm tra định kỳ)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lịch kiểm tra |
| `school_id` / `class_id` / `grade_level` | `UUID` / `INTEGER` | FK, Index / Nullable | Mã trường, lớp hoặc khối áp dụng |
| `subject_id` / `semester_id` | `UUID` | FK, Nullable | Môn kiểm tra và học kỳ |
| `title` / `exam_date` / `time_slot` / `room` | `VARCHAR` / `TIMESTAMP` | NOT NULL | Tên kỳ kiểm tra, ngày thi, khung giờ và phòng thi |
| `notes` / `created_at` / `updated_at` | `VARCHAR` / `TIMESTAMP` | Nullable / NOT NULL | Lưu ý vật dụng và dấu thời gian |

#### Bảng A.19: Bảng `notifications` (Thông báo, Bảng tin và Tin nhắn)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi |
| `school_id` / `sender_id` | `UUID` | FK (`schools`, `users`), NOT NULL | Trường học và người phát hành |
| `title` / `content` | `VARCHAR` / `TEXT` | NOT NULL | Tiêu đề / mã phòng chat và nội dung hoặc JSON cấu trúc |
| `category` | `VARCHAR` | Default `GENERAL` | Phân loại (`GENERAL`, `URGENT`, `ATTENDANCE`, `FEED_POST`, `CHAT_MESSAGE`) |
| `created_at` | `TIMESTAMP` | NOT NULL | Thời điểm phát hành |

#### Bảng A.20: Bảng `notification_acknowledgements` (Xác nhận Đã đọc Thông báo)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lượt xác nhận |
| `school_id` | `UUID` | FK (`schools`), Index | Mã trường học |
| `notification_id` / `user_id` | `UUID` | FK, Unique tổ hợp | Mã thông báo và người nhận xác nhận |
| `read_at` / `acknowledged_at` / `ip_address` | `TIMESTAMP` / `VARCHAR` | NOT NULL / Nullable | Thời điểm mở đọc, bấm xác nhận đã nắm thông tin và địa chỉ IP |

#### Bảng A.21: Bảng `device_tokens` (Mã thiết bị nhận Push Notification FCM)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh bản ghi thiết bị |
| `school_id` / `user_id` | `UUID` | FK (`schools`, `users`), Index | Mã trường học và chủ sở hữu thiết bị |
| `token` | `VARCHAR` | Unique, NOT NULL | Mã thiết bị FCM/APNs |
| `platform` / `device_name` / `is_active` | `VARCHAR` / `BOOLEAN` | Default `ANDROID`, `true` | Nền tảng (`ANDROID`, `IOS`, `WEB`), tên máy và trạng thái kích hoạt |
| `last_used_at` / `created_at` / `updated_at` | `TIMESTAMP` | NOT NULL | Thời điểm đồng bộ gần nhất và tạo/cập nhật |

#### Bảng A.22: Bảng `audit_logs` (Nhật ký kiểm toán Nghị định 13)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh nhật ký |
| `school_id` / `user_id` | `UUID` | FK (`schools`, `users`), NOT NULL | Mã trường học và người thực hiện |
| `action` / `entity_name` / `entity_id` | `VARCHAR` | NOT NULL / Nullable | Mã hành động (`UPDATE_GRADE`, `APPROVE_LEAVE`, `CAMERA_AI_ALERT`, `ASK_RAG`...) và đối tượng |
| `old_value` / `new_value` | `JSONB` | Nullable | Giá trị trước và sau thay đổi (kèm lý do sửa điểm) |
| `ip_address` / `created_at` | `VARCHAR` / `TIMESTAMP` | Nullable / NOT NULL | Địa chỉ IP nguồn và mốc thời gian |

#### Bảng A.23: Bảng `rag_documents` (Tài liệu Kho tri thức Classo AI RAG)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh tài liệu |
| `school_id` / `uploaded_by` | `UUID` | FK (`schools`, `users`), Index | Trường sở hữu và quản trị viên nạp tài liệu |
| `title` / `source_type` / `file_name` | `VARCHAR` | NOT NULL / Nullable | Tiêu đề, nguồn (`POLICY_DOC`, `NOTIFICATION`...) và tên tệp `.txt`/`.docx` |
| `audience` | `VARCHAR` | Default `ALL_SCHOOL` | Phạm vi (`ALL_SCHOOL`, `ROLE_ADMIN`, `ROLE_TEACHER`, `ROLE_PARENT`, `ROLE_STUDENT`, `GRADE`, `CLASS`, `STUDENT`, `USER`) |
| `grade_level` / `class_id` / `student_id` / `target_user_id` | `INTEGER` / `VARCHAR` | Nullable | Bộ lọc đối tượng áp dụng chi tiết |
| `raw_content` / `status` / `chunk_count` / `error_message` | `TEXT` / `VARCHAR` / `INTEGER` | Default `READY`, `0` | Nội dung gốc, trạng thái xử lý và số đoạn vector đã tạo |

#### Bảng A.24: Bảng `document_chunks` (Đoạn văn bản và Vector 768 chiều `pgvector`)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh đoạn văn bản |
| `school_id` / `document_id` | `UUID` | FK (`schools`, `rag_documents`), Index | Mã trường (SQL Pre-Filter) và tài liệu gốc |
| `chunk_index` / `section_title` / `source_type` | `INTEGER` / `VARCHAR` | NOT NULL / Nullable | Thứ tự đoạn, tiêu đề Điều/Mục tiếng Việt và loại nguồn |
| `audience` / `grade_level` / `class_id` / `student_id` / `target_user_id` | `VARCHAR` / `INTEGER` | Index tổ hợp | Metadata phân quyền lọc trước khi tính khoảng cách vector |
| `content` / `token_count` | `TEXT` / `INTEGER` | NOT NULL / Default `0` | Nội dung văn bản của đoạn và số token ước lượng |
| `embedding` | `vector(768)` | HNSW Index, Nullable | Vector ngữ nghĩa 768 chiều trên phần mở rộng `pgvector` |

#### Bảng A.25: Bảng `classroom_cameras` (Quản lý Camera Lớp học & Khu vực Trường)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh camera |
| `school_id` / `class_id` | `UUID` | FK (`schools`, `classes`), Index | Trường học và lớp gắn camera (`NULL` với Cổng, Bếp ăn, Sân chơi) |
| `name` / `zone_type` / `location` | `VARCHAR` | Default `CLASSROOM` | Tên thiết bị, khu vực (`CLASSROOM`, `GATE`, `CANTEEN`, `PLAYGROUND`, `HALLWAY`) và vị trí |
| `stream_protocol` / `stream_url` / `status` / `resolution` | `VARCHAR` | Default `DEMO_LIVE`, `ONLINE`, `1080p` | Giao thức phát, đường dẫn luồng video, trạng thái và độ phân giải |
| `is_audio_enabled` / `parent_view_enabled` / `parent_view_schedule` | `BOOLEAN` / `JSONB` | Default `false` | Cấu hình tắt âm thanh, công tắc quyền xem và khung giờ cho phụ huynh |
| `ai_enabled` / `ai_config` / `last_heartbeat_at` | `BOOLEAN` / `JSONB` / `TIMESTAMP` | Default `true` | Bật/tắt AI 2 tầng, ngưỡng động học theo góc máy và nhịp kiểm tra kết nối |

#### Bảng A.26: Bảng `camera_alert_events` (Cảnh báo An toàn Học đường AI 2 Tầng)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh sự kiện cảnh báo |
| `school_id` / `camera_id` / `class_id` | `UUID` | FK, Index | Trường học, camera phát hiện và lớp liên quan |
| `event_type` / `severity` | `VARCHAR` | Default `FIGHT_SUSPECTED`, `MEDIUM` | Loại sự cố (`FIGHT_SUSPECTED`, `FALL_DETECTED`, `CROWD_ANOMALY`) và mức độ |
| `stage1_score` / `peak_arm_speed` / `max_pair_iou` / `track_ids` | `FLOAT` / `JSONB` | Nullable | Chỉ số động học Tầng 1 (vận tốc tay chuẩn hóa, IoU, danh sách ID BoT-SORT) |
| `stage2_verified` / `stage2_category` / `stage2_reason` | `BOOLEAN` / `VARCHAR` / `TEXT` | Default `false` | Kết quả xác minh Tầng 2 (`FIGHT`, `PUSHING`, `FALL`, `PLAYFUL`, `NORMAL`) và giải thích tiếng Việt |
| `clip_url` / `thumbnail_url` | `VARCHAR` | Nullable | Đường dẫn clip bằng chứng 1,5s pre/post và ảnh đỉnh điểm đã làm mờ mặt |
| `status` / `reviewed_by` / `review_note` / `reviewed_at` | `VARCHAR` / `UUID` / `TEXT` | Default `NEW`, FK (`users`) | Quy trình xử lý BGH (`NEW`, `CONFIRMED`, `FALSE_ALARM`, `RESOLVED`) |

#### Bảng A.27: Bảng `consent_forms` (Phiếu Đồng ý Điện tử)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phiếu đồng ý |
| `school_id` / `created_by` | `UUID` | FK (`schools`, `users`), Index | Trường học và BGH/GVCN phát hành phiếu |
| `title` / `description` / `category` | `VARCHAR` / `TEXT` | Default `FIELD_TRIP` | Tiêu đề, nội dung và nhóm (`FIELD_TRIP`, `HEALTH_CHECK`, `EXTRACURRICULAR`, `MEDIA_PHOTO`) |
| `target_scope` / `grade_level` / `class_id` | `VARCHAR` / `INTEGER` / `UUID` | Default `CLASS` | Phạm vi gửi (`ALL_SCHOOL`, `GRADE`, `CLASS`) |
| `deadline` / `attachments` / `status` | `TIMESTAMP` / `JSONB` / `VARCHAR` | Default `OPEN` | Hạn chót phản hồi, tệp đính kèm và trạng thái đóng/mở phiếu |

#### Bảng A.28: Bảng `consent_responses` (Phản hồi Ký xác nhận của Phụ huynh)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phản hồi |
| `school_id` / `parent_id` | `UUID` | FK (`schools`, `users`), Index | Trường học và phụ huynh thực hiện ký xác nhận |
| `form_id` / `student_id` | `UUID` | FK, Unique tổ hợp | Phiếu đồng ý và học sinh được xác nhận |
| `decision` / `note` / `ip_address` / `responded_at` | `VARCHAR` / `TEXT` / `TIMESTAMP` | NOT NULL / Nullable | Quyết định (`APPROVED` / `DECLINED`), ghi chú, IP kiểm toán và thời điểm ký |

#### Bảng A.29: Bảng `tuition_invoices` (Hóa đơn Học phí & Bán trú)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hóa đơn |
| `school_id` / `student_id` / `semester_id` | `UUID` | FK, Index | Trường học, học sinh và học kỳ áp dụng |
| `invoice_code` | `VARCHAR` | Unique, NOT NULL | Mã hóa đơn định danh nội dung chuyển khoản VietQR (VD: `CLS26120001`) |
| `title` / `items` | `VARCHAR` / `JSONB` | NOT NULL / Default `[]` | Tên đợt thu và danh sách khoản thu `[{ name, amount }]` |
| `total_amount` / `paid_amount` / `due_date` | `INTEGER` / `DATE` | NOT NULL / Default `0` | Tổng tiền phải thu, số tiền đã đối soát (VNĐ) và hạn đóng |
| `status` / `paid_at` / `created_by` | `VARCHAR` / `TIMESTAMP` / `UUID` | Default `UNPAID`, Index | Trạng thái (`UNPAID`, `PARTIAL`, `PAID`, `OVERDUE`, `CANCELLED`) và người tạo |

#### Bảng A.30: Bảng `tuition_payments` (Giao dịch Đối soát Thanh toán VietQR / Kế toán)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh giao dịch |
| `school_id` / `invoice_id` | `UUID` | FK (`schools`, `tuition_invoices`), Index | Trường học và hóa đơn được gạch nợ |
| `amount` / `method` / `provider` | `INTEGER` / `VARCHAR` | Default `VIETQR_WEBHOOK`, `SEPAY` | Số tiền thực nhận, phương thức và kênh đối soát (`SEPAY`, `PAYOS`, `CASSO`, `ACCOUNTANT`) |
| `external_tx_id` | `VARCHAR` | Unique, NOT NULL | Mã giao dịch ngân hàng (chống ghi nhận trùng – Idempotent) |
| `verified_by` / `note` / `raw_payload` / `paid_at` | `UUID` / `TEXT` / `JSONB` / `TIMESTAMP` | FK (`users`), Nullable | Kế toán đối soát, ghi chú, payload webhook gốc và thời điểm ghi có |

#### Bảng A.31: Bảng `medication_requests` (Phiếu Dặn uống thuốc Bán trú)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh phiếu dặn thuốc |
| `school_id` / `student_id` / `parent_id` | `UUID` | FK, Index | Trường học, học sinh và phụ huynh gửi phiếu |
| `medicine_name` / `dosage` / `schedule_times` | `VARCHAR` / `JSONB` | NOT NULL / Default `[]` | Tên thuốc, liều lượng và các khung giờ uống trong ngày |
| `start_date` / `end_date` | `DATE` | NOT NULL | Khoảng ngày áp dụng |
| `prescription_image_url` / `allergy_notes` | `VARCHAR` / `TEXT` | NOT NULL / Nullable | Ảnh chụp đơn thuốc bác sĩ (bắt buộc) và lưu ý dị ứng |
| `status` / `reviewed_by` / `reviewed_at` / `nurse_note` | `VARCHAR` / `UUID` / `TIMESTAMP` | Default `PENDING_NURSE`, FK (`users`) | Thẩm định chuyên môn của Y tế trường (`SCHOOL_NURSE`) |

#### Bảng A.32: Bảng `medication_logs` (Nhật ký Cho uống thuốc 3 Đúng)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lượt uống thuốc |
| `school_id` / `request_id` | `UUID` | FK (`schools`, `medication_requests`), Index | Trường học và phiếu dặn thuốc gốc |
| `administered_date` / `time_slot` | `DATE` / `VARCHAR` | NOT NULL | Ngày và khung giờ thực hiện cữ thuốc |
| `administered_by` / `status` | `UUID` / `VARCHAR` | FK (`users`), Default `GIVEN` | Y tế trường/GVCN cho uống và trạng thái (`GIVEN` / `SKIPPED`) |
| `note` / `administered_at` | `TEXT` / `TIMESTAMP` | Nullable / NOT NULL | Tình trạng học sinh sau uống và thời điểm ghi nhận |

#### Bảng A.33: Bảng `meal_cut_requests` (Báo Cắt cơm Bán trú trước 08:00)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh lượt báo cắt cơm |
| `school_id` / `parent_id` | `UUID` | FK (`schools`, `users`), Index | Trường học và phụ huynh báo cắt cơm |
| `student_id` / `meal_date` | `UUID` / `DATE` | FK, Unique tổ hợp, Index | Học sinh và ngày cắt cơm (ràng buộc báo trước 08:00 sáng) |
| `reason` / `refund_amount` / `status` | `TEXT` / `INTEGER` / `VARCHAR` | Default `35000`, `CONFIRMED` | Lý do, mức hoàn trừ suất ăn (VNĐ) và trạng thái (`CONFIRMED` / `CANCELLED`) |

#### Bảng A.34: Bảng `student_dietary_profiles` (Hồ sơ Dị ứng Thực phẩm Bán trú)

| Tên trường | Kiểu dữ liệu | Khóa / Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK | Mã định danh hồ sơ dinh dưỡng |
| `school_id` / `student_id` | `UUID` | FK (`schools`, `students`), Unique | Trường học và mã học sinh (mỗi học sinh 01 hồ sơ riêng) |
| `allergens` / `other_allergy` | `JSONB` / `TEXT` | Default `[]` / Nullable | Danh sách tác nhân dị ứng (hải sản, sữa bò, đậu phộng...) và mô tả thêm |
| `substitute_note` / `updated_by` | `TEXT` / `UUID` | Nullable / FK (`users`) | Ghi chú món thay thế cho bếp bán trú và người cập nhật gần nhất |
