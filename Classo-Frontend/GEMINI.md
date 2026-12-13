# Classo-Frontend Guidelines

## Tech Stack
- Framework: Next.js 14+ (App Router)
- Styling: Tailwind CSS v3/v4 + Shadcn UI (Radix UI)
- State Management: TanStack Query (React Query) + Zustand
- Forms: React Hook Form + Zod
- Icons: Lucide React

## Key UI/UX Rules
1. Màn hình phân tách theo 4 nhóm người dùng:
   - `/(admin)`: Quản trị BGH
   - `/(teacher)`: Giáo viên (Điểm danh, Sổ điểm, Lớp học)
   - `/(parent)`: Phụ huynh (Con cái, Bảng điểm, Đơn xin nghỉ)
   - `/(student)`: Học sinh (TKB, Điểm, Bài tập)
2. Bảng nhập điểm phải mượt mà, hỗ trợ phím điều hướng mũi tên và Enter lưu ngay.
3. Luôn có Skeleton Loading và Error Boundary khi tải dữ liệu từ API.
