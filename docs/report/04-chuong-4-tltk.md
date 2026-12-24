# CHƯƠNG 4: KẾT LUẬN VÀ KIẾN NGHỊ

## 4.1 Kết luận chung

Sau quá trình nghiên cứu, phân tích thiết kế, cài đặt và kiểm thử, đề tài **“Classo – Nền tảng quản lý trường học và sổ liên lạc điện tử đa trường tích hợp AI RAG”** đã hoàn thành toàn diện các mục tiêu đề ra. Em đã xây dựng hoàn chỉnh một hệ thống phần mềm theo mô hình Monorepo kết nối xuyên suốt các nhóm người dùng trong trường Tiểu học bán trú (Ban Giám Hiệu, Giáo viên, Y tế trường, Phụ huynh và Học sinh) trên cả nền tảng Web, ứng dụng di động Flutter và dịch vụ AI Thị giác máy tính.

Những kết quả nổi bật mà đồ án đạt được bao gồm:

- **Hoàn thiện kiến trúc đa trường an toàn và tuân thủ bảo vệ dữ liệu trẻ em:** Xây dựng thành công cơ sở dữ liệu PostgreSQL 16 gồm **34 bảng dữ liệu** và **05 kiểu liệt kê** gắn mã định danh trường (`school_id`), áp dụng Nguyên tắc Mỏ neo để đảm bảo khả năng mở rộng bền vững (mở rộng thêm 11 bảng vệ tinh cho Camera AI, Phiếu đồng ý, Học phí VietQR, Dặn uống thuốc, Xác nhận thông báo và Cắt cơm/Dị ứng bán trú mà không ảnh hưởng dữ liệu cũ); triển khai kiểm soát truy cập kép RBAC (06 vai trò gồm cả `SCHOOL_NURSE`) và ABAC, băm mật khẩu Argon2, `RateLimitGuard`, tiêu đề bảo mật HTTP, làm mờ khuôn mặt trẻ em bằng 5 khớp đầu YOLO và hệ thống nhật ký kiểm toán (`audit_logs`) đáp ứng nghiêm ngặt Nghị định 13/2023/NĐ-CP [1].
- **Hoàn thiện trọn bộ nghiệp vụ quản trị, bán trú và AI trên dịch vụ hậu đài (`Classo-Backend` & `Classo-Vision`):** Xây dựng **21 module nghiệp vụ** với **25 bộ điều khiển (135 điểm cuối REST API)**, **01 cổng WebSocket `/realtime`** và dịch vụ Python **`Classo-Vision` 2 tầng** (`YOLO11s-pose + BoT-SORT + Face Blur + Gemini Vision`), bao phủ toàn diện từ quản trị học vụ, Import/Export Excel BullMQ, điểm danh 1-chạm, đơn nghỉ học tự đồng bộ, sổ điểm Thông tư 27/2020/TT-BGDĐT [2], Camera lớp học Live Wall + cảnh báo xô xát realtime cho đến các phân hệ bán trú chuyên sâu (Weekly Digest, Xác nhận thông báo, Phiếu đồng ý điện tử, Học phí đối soát VietQR Webhook, Dặn uống thuốc có Y tế trường duyệt, Báo cắt cơm trước 08:00 & Hồ sơ dị ứng thực phẩm).
- **Tích hợp thành công Classo AI RAG phân tầng theo vai trò và che giấu PII:** Triển khai kho tri thức đa trường trên `pgvector` với **18 bộ tài liệu phân tầng (`ALL_SCHOOL`, `ROLE_ADMIN`, `ROLE_TEACHER`, `ROLE_PARENT`, `ROLE_STUDENT`, `GRADE`, `CLASS` — 129 chunks)** cùng khả năng tải lên tệp `.txt`/`.docx`, tìm kiếm lai (Hybrid Search) có tiền lọc quyền trong SQL trước khi tính khoảng cách vector, lớp `PiiMaskerService` che giấu thông tin cá nhân trước khi gọi Gemini (`gemini-3.5-flash-lite` có retry/fallback tự động), **14 công cụ** gọi dữ liệu có cấu trúc theo đúng phạm vi vai trò và giao diện hiển thị Markdown `RagAnswerRenderer`.
- **Đồng bộ trải nghiệm đa nền tảng và sẵn sàng triển khai thực tế:** Hoàn thiện **38 trang giao diện Web** trên Next.js 14 (biên dịch tĩnh 38/38 trang không lỗi) và ứng dụng di động Flutter (`Classo-Mobile`) đồng bộ đầy đủ theo dữ liệu chuẩn **Trường Tiểu học Kim Đồng (`TH-KD`, 32 học sinh Khối 1–5, 11 CBGV + Y tế trường, 27 phụ huynh)**, có lưu đệm ngoại tuyến (`OfflineCacheService`) và quản lý thiết bị nhận thông báo đẩy (`DeviceToken`). Toàn bộ hệ thống được kiểm chứng bằng **59 kịch bản kiểm thử đơn vị và cách ly đa trường trên Jest (14/14 suites đạt 100%)**, **06 kịch bản Flutter Test đạt 100%**, **03 bộ kịch bản E2E Playwright**, thực nghiệm GPU RTX 3050 cho `Classo-Vision` và đóng gói hoàn chỉnh bằng Docker Compose + Nginx Reverse Proxy.

## 4.2 Những hạn chế còn tồn tại

Bên cạnh các kết quả đạt được, em thẳng thắn nhìn nhận một số hạn chế còn tồn tại trong khuôn khổ thời gian thực hiện đồ án chuyên ngành:

- **Chưa hoàn thiện bộ đánh giá định lượng quy mô lớn cho Classo AI RAG:** Hệ thống AI RAG đã vận hành ổn định về mặt kỹ thuật (Pre-Filter, Hybrid Search, PII Masking, Tool Calling), tuy nhiên bộ kiểm thử tự động gồm 40 câu hỏi đa vai trò nhằm đo lường định lượng độ chính xác truy xuất, tỷ lệ từ chối câu hỏi ngoài phạm vi và kiểm thử xâm nhập rò rỉ dữ liệu liên phụ huynh (kế hoạch Sprint 19) vẫn đang trong quá trình xây dựng và chuẩn hóa *(số liệu đánh giá định lượng: [cần bổ sung sau khi hoàn tất Sprint 19])*.
- **Thông báo đẩy FCM và môi trường phát hành ứng dụng di động:** Luồng lưu trữ mã thiết bị (`device_tokens`) và gọi API FCM đã được cài đặt đầy đủ, nhưng trong môi trường phát triển hiện tại mới chạy ở chế độ mô phỏng nhật ký có cấu trúc do chưa gắn khóa dự án Firebase sản xuất (`FCM_SERVER_KEY`) và chứng chỉ Apple Push Notification Service (APNs) để phân phối chính thức lên Google Play / App Store.
- **Phạm vi kiểm thử tải thực tế ở quy mô nhiều trường cùng lúc:** Các bài kiểm thử hiện nay tập trung vào đúng đắn nghiệp vụ, cách ly đa trường và kiểm thử E2E trên dữ liệu mẫu; hệ thống chưa có điều kiện đo kiểm hiệu năng chịu tải đồng thời (Load Testing) ở quy mô hàng chục nghìn phụ huynh truy cập cùng một thời điểm đầu giờ học *(kết quả đo tải thực tế: [cần bổ sung khi triển khai Pilot])*.
- **Chưa liên thông trực tiếp cơ sở dữ liệu ngành và hạ tầng ngân hàng thật:** Phân hệ Học phí VietQR và Webhook đối soát (`SePay`/`payOS`/`Casso`) đã được cài đặt đầy đủ và kiểm thử tự động, song chưa kết nối tài khoản ngân hàng thực tế của nhà trường; tương tự, tính năng đồng bộ hai chiều với hệ thống ngành Giáo dục (EMIS/SMAS) cần được cấp quyền kết nối API chính thức ở giai đoạn triển khai diện rộng.

## 4.3 Kiến nghị và hướng phát triển tương lai

Từ nền tảng kiến trúc đa trường và Nguyên tắc Mỏ neo đã thiết lập, em đề xuất các hướng nghiên cứu và phát triển tiếp theo cho hệ thống Classo:

1. **Hoàn thiện bộ kiểm định chất lượng và an toàn AI RAG (Sprint 19):** Xây dựng bộ 40 câu hỏi đánh giá chuẩn hóa cho 04 vai trò kèm kiểm thử tự động chống rò rỉ dữ liệu giữa các phụ huynh và giữa các trường; đồng thời đo đạc độ trễ phản hồi và tối ưu kích thước đoạn cắt (Chunk size) cho văn bản hành chính giáo dục tiếng Việt.
2. **Đưa vào vận hành thử nghiệm (Pilot) và kiểm thử chịu tải:** Triển khai cụm Docker Production (`Classo-Infra/docker-compose.prod.yml`) tại 1–2 trường phổ thông thử nghiệm, kết nối khóa FCM/APNs thật, phát hành bản beta trên Google Play/TestFlight và thực hiện kiểm thử tải bằng công cụ chuyên dụng (k6/Artillery) để tối ưu chỉ mục PostgreSQL và Redis Cache.
3. **Mở rộng các phân hệ vệ tinh giá trị gia tăng:** Tận dụng khả năng mở rộng không phá vỡ dữ liệu cũ của cơ sở dữ liệu để phát triển các module vệ tinh gồm: Thu học phí trực tuyến tích hợp VietQR/VNPay tự động gạch nợ; Quản lý xe buýt đưa đón học sinh có định vị GPS thời gian thực; Điểm danh tự động bằng thẻ từ RFID hoặc nhận diện khuôn mặt tại cổng trường; Y tế học đường – thực đơn bán trú; và Hệ thống học tập trực tuyến (LMS) hỗ trợ chấm trắc nghiệm tự động.
4. **Liên thông dữ liệu ngành Giáo dục:** Thiết kế cổng API đồng bộ hai chiều với các hệ thống cơ sở dữ liệu ngành (EMIS, SMAS, vnEdu) giúp nhà trường tránh nhập liệu trùng lặp khi tổng kết năm học và chuyển cấp.

---

# TÀI LIỆU THAM KHẢO

[1] Chính phủ nước Cộng hòa xã hội chủ nghĩa Việt Nam (2023). *Nghị định số 13/2023/NĐ-CP ngày 17/4/2023 về bảo vệ dữ liệu cá nhân*. Hà Nội.

[2] Bộ Giáo dục và Đào tạo (2021). *Thông tư số 22/2021/TT-BGDĐT ngày 20/7/2021 quy định về đánh giá học sinh trung học cơ sở và học sinh trung học phổ thông*. Hà Nội.

[3] NestJS Team. *NestJS Documentation — A progressive Node.js framework for building efficient, reliable and scalable server-side applications*. Truy cập tại: https://docs.nestjs.com

[4] Vercel Inc. *Next.js 14 Documentation (App Router)*. Truy cập tại: https://nextjs.org/docs

[5] Prisma Data, Inc. *Prisma ORM Documentation*. Truy cập tại: https://www.prisma.io/docs

[6] PostgreSQL Global Development Group & pgvector Contributors. *PostgreSQL 16 Documentation & pgvector: Open-source vector similarity search for Postgres*. Truy cập tại: https://www.postgresql.org/docs/16/ và https://github.com/pgvector/pgvector

[7] Google LLC. *Flutter Documentation — App Architecture and Declarative Routing (`go_router`)*. Truy cập tại: https://docs.flutter.dev

[8] Socket.IO Contributors. *Socket.IO v4 Documentation*. Truy cập tại: https://socket.io/docs/v4/

[9] Taskforce.sh Inc. *BullMQ Documentation — Message Queue and Batch Processing for Node.js and Redis*. Truy cập tại: https://docs.bullmq.io

[10] Lewis, P., Perez, E., Piktus, A., Petroni, F., Karpukhin, V., Goyal, N., Küttler, H., Lewis, M., Yih, W., Rocktäschel, T., Riedel, S., & Kiela, D. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*. Advances in Neural Information Processing Systems (NeurIPS 2020), 33, 9459–9474.

[11] Cormack, G. V., Clarke, C. L. A., & Buettcher, S. (2009). *Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods*. Proceedings of the 32nd International ACM SIGIR Conference on Research and Development in Information Retrieval (SIGIR '09), 758–759.

[12] Google AI for Developers. *Gemini API Documentation — Embeddings and Text Generation*. Truy cập tại: https://ai.google.dev/gemini-api/docs
