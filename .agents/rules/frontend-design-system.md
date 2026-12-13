---
trigger: always_on
paths:
  - "Classo-Frontend/**"
  - "Classo-Mobile/**"
---

# Frontend Design System & UI/UX Standards (UI-UX-Pro-Max & Tailwind Patterns)

## 1. Triết lý Thiết kế (Design Philosophy)
- **Chuyên nghiệp, Giáo dục, Tin cậy**: Tránh dùng các template chung chung vô hồn. Tone màu chủ đạo là Deep Navy / Sapphire Blue kết hợp Emerald Green (cho trạng thái tích cực/điểm danh) và Amber (cảnh báo/chờ duyệt).
- **Phân luồng màn hình chuyên biệt (Role-specific UX)**:
  - **Giáo viên & Quản trị**: Tối ưu cho bàn phím, mật độ thông tin cao (high density), bảng biểu có sorting, filtering nhanh, phím tắt điều hướng nhập điểm.
  - **Phụ huynh & Học sinh**: Card-based, typography lớn dễ đọc trên điện thoại, visual badge trực quan (điểm danh, thời khóa biểu, thông báo mới).

## 2. Quy chuẩn React & Next.js Best Practices
- Sử dụng Next.js App Router với kiến trúc Server Components (RSC) mặc định cho việc fetch data; chỉ dùng `'use client'` ở lá cây component cần tương tác (Form, Interactive Table, Realtime Chat).
- Quản lý trạng thái client: Zustand hoặc TanStack Query (React Query) cho caching server state.
- Validate toàn bộ Form bằng **React Hook Form** + **Zod Schema**.

## 3. Tailwind CSS & UI Patterns
- Dùng CSS Variables cho theme (Hỗ trợ Light/Dark mode).
- Tránh inline magic numbers: Luôn dùng spacing scale chuẩn của Tailwind (`p-4`, `gap-3`, `rounded-xl`).
- Micro-interactions: Thêm animation mượt mà (Framer Motion hoặc Tailwind transition) khi bấm nút, mở modal, duyệt đơn xin nghỉ học, cập nhật điểm danh.
- Loading & Error States: Mọi trang đều có Skeleton Loader và Error Boundary riêng biệt.
