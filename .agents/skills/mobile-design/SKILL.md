---
name: mobile-design
description: Hướng dẫn thiết kế và xây dựng ứng dụng di động với Expo / React Native cho Classo. Tập trung vào trải nghiệm mượt mà của Phụ huynh và Học sinh, Push Notification, Offline Caching và đồng bộ với Web Monorepo.
---

# Mobile Design Skill for Classo (Expo / React Native)

1. **Nguyên tắc Mobile-First**:
   - Sử dụng React Native với Expo Router (File-based routing).
   - Tái sử dụng TypeScript interfaces và DTOs từ monorepo chung.
2. **Push Notifications**:
   - Tích hợp Firebase Cloud Messaging (FCM) / Expo Push Service cho thông báo tức thì (Con đến lớp, Con vắng mặt, Điểm thi mới, Lời nhắn từ GVCN).
3. **Cơ chế Offline & Cache**:
   - Sử dụng React Query và AsyncStorage để lưu tạm thời khóa biểu, danh bạ trường lớp khi mất kết nối mạng.
