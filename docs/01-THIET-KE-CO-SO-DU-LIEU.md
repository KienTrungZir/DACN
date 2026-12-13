# CLASSO - THIẾT KẾ CƠ SỞ DỮ LIỆU (POSTGRESQL MULTI-TENANT)

## 1. Nguyên Tắc Thiết Kế
- **Multi-Tenant Strategy**: Shared Database, Shared Schema với cột phân vùng `school_id UUID NOT NULL REFERENCES schools(id)` ở tất cả các bảng nghiệp vụ.
- **Tính toàn vẹn**: Khóa ngoại nghiêm ngặt, chỉ mục (Index) trên cặp `(school_id, ...)` để tăng tốc độ truy vấn đa trường.
- **Kiểm soát dấu vết**: Mọi bảng đều có `created_at`, `updated_at`, `created_by`, `updated_by`.

---

## 2. Danh Mục Các Bảng Cốt Lõi

### A. Quản Trị Hệ Thống & Trường Học
1. **`schools`**: Thông tin trường học (Tenant chính)
   - `id` (UUID PK), `code` (Unique: vd "THPT-CHU-VAN-AN"), `name`, `address`, `phone`, `email`, `logo_url`, `settings` (JSONB), `status`, `created_at`, `updated_at`.
2. **`academic_years`**: Niên khóa
   - `id` (UUID PK), `school_id` (FK), `name` ("2026-2027"), `start_date`, `end_date`, `is_current` (Boolean).
3. **`semesters`**: Học kỳ
   - `id` (UUID PK), `academic_year_id` (FK), `school_id` (FK), `name` ("Học kỳ 1", "Học kỳ 2"), `start_date`, `end_date`, `is_current` (Boolean).

### B. Người Dùng & Phân Quyền
4. **`users`**: Tài khoản người dùng toàn hệ thống
   - `id` (UUID PK), `email` (Nullable Unique), `phone` (Unique), `password_hash`, `full_name`, `avatar_url`, `gender`, `date_of_birth`, `status`, `created_at`, `updated_at`.
5. **`user_school_roles`**: Phân quyền người dùng theo từng trường
   - `id` (UUID PK), `user_id` (FK), `school_id` (FK), `role` (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `TEACHER`, `PARENT`, `STUDENT`).
6. **`teachers`**: Hồ sơ giáo viên
   - `id` (UUID PK), `user_id` (FK), `school_id` (FK), `teacher_code`, `specialty_subject`, `qualification`.
7. **`students`**: Hồ sơ học sinh
   - `id` (UUID PK), `user_id` (FK Nullable), `school_id` (FK), `student_code`, `full_name`, `date_of_birth`, `gender`, `address`, `status` (Đang học, Chuyển trường, Tốt nghiệp).
8. **`parent_student_relations`**: Liên kết Phụ huynh - Con cái
   - `id` (UUID PK), `parent_user_id` (FK users), `student_id` (FK students), `relationship` (Cha, Mẹ, Người giám hộ), `is_primary_contact` (Boolean).

### C. Cơ Cấu Lớp Học & Phân Công
9. **`classes`**: Lớp học theo niên khóa
   - `id` (UUID PK), `school_id` (FK), `academic_year_id` (FK), `grade_level` (1..12), `name` ("10A1"), `room_number`, `homeroom_teacher_id` (FK teachers).
10. **`class_students`**: Danh sách học sinh theo lớp
    - `id` (UUID PK), `class_id` (FK), `student_id` (FK), `academic_year_id` (FK), `school_id` (FK), `roll_number` (Số thứ tự trong lớp).
11. **`subjects`**: Môn học
    - `id` (UUID PK), `school_id` (FK), `name` ("Toán", "Ngữ Văn", "Tiếng Anh"), `code`, `grade_level`, `type` (Tính điểm hay Đánh giá nhận xét).
12. **`teacher_assignments`**: Phân công giảng dạy
    - `id` (UUID PK), `school_id` (FK), `class_id` (FK), `subject_id` (FK), `teacher_id` (FK), `academic_year_id` (FK).

### D. Điểm Danh & Nghỉ Học
13. **`attendance_records`**: Bảng điểm danh
    - `id` (UUID PK), `school_id` (FK), `class_id` (FK), `student_id` (FK), `date` (DATE), `session` (Sáng, Chiều, hoặc Tiết học), `status` (`PRESENT`, `EXCUSED_ABSENCE`, `UNEXCUSED_ABSENCE`, `LATE`), `reason`, `recorded_by` (FK users).
14. **`leave_requests`**: Đơn xin phép nghỉ học
    - `id` (UUID PK), `school_id` (FK), `student_id` (FK), `parent_user_id` (FK users), `from_date` (DATE), `to_date` (DATE), `reason`, `attachment_urls` (JSONB), `status` (`PENDING`, `APPROVED`, `REJECTED`), `reviewed_by` (FK users), `reviewed_at`, `review_note`.

### E. Điểm Số & Đánh Giá
15. **`grade_entries`**: Bảng điểm chi tiết
    - `id` (UUID PK), `school_id` (FK), `student_id` (FK), `class_id` (FK), `subject_id` (FK), `semester_id` (FK), `assessment_type` (`ORAL`, `15_MIN`, `45_MIN`, `MID_TERM`, `FINAL_TERM`), `score` (DECIMAL 4,2), `comment` (TEXT), `entered_by` (FK users).
16. **`grade_summaries`**: Điểm tổng kết học kỳ/năm
    - `id` (UUID PK), `school_id` (FK), `student_id` (FK), `semester_id` (FK), `subject_id` (FK), `gpa_subject` (DECIMAL 4,2), `academic_rank` (Giỏi, Khá, Trung bình, Yếu), `conduct_rank` (Tốt, Khá, Đạt, Chưa đạt).

### F. Giao Tiếp & Nhật Ký
17. **`notifications`**: Thông báo & Tin tức
    - `id` (UUID PK), `school_id` (FK), `title`, `content`, `category` (`GENERAL`, `ATTENDANCE`, `GRADE`, `URGENT`), `target_type` (`ALL`, `GRADE`, `CLASS`, `INDIVIDUAL`), `target_id` (UUID Nullable), `sender_id` (FK users).
18. **`messages`**: Tin nhắn trao đổi
    - `id` (UUID PK), `school_id` (FK), `sender_id` (FK users), `receiver_id` (FK users), `class_id` (FK Nullable), `content`, `is_read` (Boolean), `created_at`.
19. **`audit_logs`**: Nhật ký kiểm toán bảo mật
    - `id` (UUID PK), `school_id` (FK), `user_id` (FK), `action` ("UPDATE_GRADE", "EXPORT_STUDENTS", "APPROVE_LEAVE"), `entity_name`, `entity_id`, `old_value` (JSONB), `new_value` (JSONB), `ip_address`, `user_agent`, `created_at`.
