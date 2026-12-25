# CHƯƠNG 4. KẾT LUẬN VÀ KIẾN NGHỊ

## 4.1 Kết luận chung

Sau quá trình nghiên cứu, phân tích thiết kế, cài đặt và kiểm thử thực nghiệm, đề tài **“Classo – Nền tảng quản lý trường học và sổ liên lạc điện tử đa trường tích hợp AI RAG”** đã hoàn thành toàn diện các mục tiêu đề ra. Em đã xây dựng hoàn chỉnh một hệ thống phần mềm theo mô hình Monorepo kết nối xuyên suốt 06 vai trò trong môi trường trường Tiểu học bán trú (Quản trị viên nền tảng, Ban Giám Hiệu, Giáo viên, Cán bộ Y tế trường học, Phụ huynh và Học sinh) trên cả nền tảng Web, ứng dụng di động Flutter và dịch vụ AI Thị giác máy tính.

Những kết quả nổi bật mà đồ án đạt được bao gồm:

- **Hoàn thiện kiến trúc đa trường an toàn và tuân thủ bảo vệ dữ liệu trẻ em:** Xây dựng thành công cơ sở dữ liệu PostgreSQL 16 gồm **34 bảng dữ liệu** và **05 kiểu liệt kê** gắn mã định danh trường (`school_id`), tuân thủ Nguyên tắc Mỏ neo để mở rộng bền vững các phân hệ vệ tinh (Camera AI, Phiếu đồng ý, Học phí VietQR, Dặn uống thuốc, Xác nhận thông báo và Cắt cơm – Dị ứng bán trú) mà không làm ảnh hưởng dữ liệu cốt lõi; triển khai kiểm soát truy cập kép RBAC–ABAC, băm mật khẩu Argon2, `RateLimitGuard`, tiêu đề bảo mật HTTP, làm mờ khuôn mặt trẻ em bằng 5 khớp đầu YOLO và hệ thống nhật ký kiểm toán (`audit_logs`) đáp ứng nghiêm ngặt Nghị định 13/2023/NĐ-CP [3].
- **Hoàn thiện trọn bộ nghiệp vụ quản trị Tiểu học bán trú trên dịch vụ hậu đài (`Classo-Backend` & `Classo-Vision`):** Xây dựng **21 module nghiệp vụ** với **25 bộ điều khiển (135 điểm cuối REST API)**, **01 cổng WebSocket `/realtime`** và dịch vụ Python **`Classo-Vision` 2 tầng** (`YOLO11s-pose + BoT-SORT + Face Blur + Gemini Vision`), đáp ứng đầy đủ từ quản trị học vụ, Import/Export Excel BullMQ, điểm danh 1-chạm, đơn nghỉ học tự đồng bộ, sổ điểm chuẩn Thông tư 27/2020/TT-BGDĐT [2], Camera lớp học Live Wall + cảnh báo xô xát thời gian thực cho đến các phân hệ bán trú chuyên sâu (Tóm tắt tuần, Xác nhận đã đọc, Phiếu đồng ý điện tử, Học phí đối soát VietQR Webhook lũy đẳng, Phiếu dặn uống thuốc có Y tế trường duyệt, Báo cắt cơm trước 08:00 và Hồ sơ dị ứng thực phẩm).
- **Tích hợp thành công Classo AI RAG phân tầng theo vai trò và che giấu PII:** Triển khai kho tri thức đa trường trên `pgvector` với **18 bộ tài liệu phân tầng** (`129` đoạn vector) kèm khả năng tải lên tệp `.txt`/`.docx`, tìm kiếm lai có tiền lọc quyền trực tiếp trong SQL trước khi tính khoảng cách vector, lớp `PiiMaskerService` che giấu thông tin cá nhân trước khi gọi Gemini (`gemini-3.5-flash-lite` có tự động thử lại và dự phòng), **14 công cụ** tra cứu dữ liệu có cấu trúc đúng phân quyền và giao diện hiển thị Markdown trực quan kèm trích dẫn bấm được.
- **Đồng bộ trải nghiệm đa nền tảng và kiểm chứng tự động:** Hoàn thiện **38 trang giao diện Web** trên Next.js 14 (biên dịch tĩnh `38/38` trang không lỗi) và ứng dụng di động Flutter (`Classo-Mobile`) đồng bộ đầy đủ dữ liệu chuẩn **Trường Tiểu học Kim Đồng (`TH-KD`, 32 học sinh Khối 1–5, 06 lớp `1A1`–`5A2`, 11 CBGV + Y tế trường, 27 phụ huynh)**, tích hợp lưu đệm ngoại tuyến và quản lý thiết bị nhận đẩy FCM. Toàn bộ hệ thống được xác minh qua **14/14 bộ kiểm thử Jest (59/59 kịch bản đạt 100%)**, **06/06 kịch bản Flutter Test**, **03 bộ kịch bản E2E Playwright**, thực nghiệm GPU RTX 3050 trên 05 video CCTV thực tế (bắt chuẩn `1/1` sự cố xô xát, `0` báo nhầm trên 04 clip thường) và đóng gói hoàn chỉnh bằng Docker Compose + Nginx Reverse Proxy.

## 4.2 Những hạn chế còn tồn tại

Bên cạnh các kết quả đạt được, em thẳng thắn nhìn nhận một số hạn chế còn tồn tại trong khuôn khổ thời gian thực hiện đồ án chuyên ngành:

- **Quy mô kiểm định định lượng cho Classo AI RAG:** Hệ thống AI RAG đã hoàn thiện về kiến trúc bảo mật (tiền lọc quyền SQL, che giấu PII, gọi công cụ theo vai trò) và kiểm thử chức năng, nhưng chưa xây dựng bộ dữ liệu kiểm định định lượng quy mô lớn (hàng trăm câu hỏi đa dạng theo nhiều tình huống biên) để đánh giá sâu các chỉ số truy hồi (Recall@K, Faithfulness) trên nhiều trường học thực tế khác nhau.
- **Môi trường phát hành thực tế cho Thông báo đẩy và Đối soát ngân hàng:** Luồng quản lý mã thiết bị FCM và Webhook đối soát học phí VietQR (`SePay`/`payOS`/`Casso`) đã được cài đặt hoàn chỉnh và kiểm thử tự động trong môi trường phát triển, song chưa gắn chứng chỉ phát hành ứng dụng di động chính thức (Google Play / App Store) và chưa kết nối tài khoản ngân hàng thương mại thực tế của nhà trường.
- **Yêu cầu tài nguyên phần cứng cho AI Vision quy mô lớn và kiểm thử chịu tải:** Mô hình Tầng 1 `YOLO11s-pose` hoạt động mượt trên GPU RTX 3050 (VRAM 4 GB) với 5–9 luồng camera đồng thời; khi triển khai ở trường có 30–50 phòng học cần tối ưu xuất mô hình sang định dạng TensorRT/ONNX và phân cụm nhiều nút xử lý biên. Đồng thời, hệ thống chưa thực hiện kiểm thử chịu tải quy mô hàng chục nghìn truy cập đồng thời đầu giờ học.

## 4.3 Kiến nghị và hướng phát triển tương lai

Từ nền tảng kiến trúc đa trường và Nguyên tắc Mỏ neo đã thiết lập, em đề xuất bốn hướng phát triển tiếp theo cho hệ thống Classo:

1. **Chuẩn hóa bộ đánh giá chất lượng và an toàn AI RAG:** Xây dựng bộ kịch bản kiểm thử tự động quy mô lớn cho cả 04 vai trò nhằm đo lường định lượng độ chính xác trích dẫn, độ trễ phản hồi và kiểm thử xâm nhập chống rò rỉ dữ liệu liên phụ huynh/liên trường.
2. **Triển khai thí điểm (Pilot) và tối ưu hóa chịu tải:** Đưa cụm Docker Production vào vận hành thí điểm tại 1–2 trường Tiểu học, tích hợp khóa FCM/APNs và cổng đối soát VietQR chính thức, kết hợp kiểm thử chịu tải bằng công cụ chuyên dụng (như k6) để tinh chỉnh chỉ mục PostgreSQL và bộ đệm Redis.
3. **Tối ưu suy luận biên cho Camera AI và mở rộng phân hệ vệ tinh:** Xuất mô hình `YOLO11s-pose` sang định dạng ONNX/TensorRT để tăng mật độ luồng camera trên mỗi máy chủ biên; đồng thời mở rộng thêm các bảng vệ tinh cho phân hệ định vị GPS xe buýt đưa đón học sinh, điểm danh cổng trường bằng thẻ từ RFID và thư viện học liệu số.
4. **Liên thông dữ liệu hai chiều với hệ thống ngành Giáo dục:** Thiết kế cổng API kết nối đồng bộ dữ liệu hồ sơ học sinh và bảng tổng kết đánh giá định kỳ với hệ thống cơ sở dữ liệu ngành (EMIS, SMAS) nhằm giảm thiểu tối đa việc nhập liệu trùng lặp cho nhà trường.

---

# TÀI LIỆU THAM KHẢO

[1] Aharon, N., Orfaig, R., & Bobrovsky, B. Z. (2022). *BoT-SORT: Robust Associations Multi-Pedestrian Tracking*. arXiv preprint arXiv:2206.08697. https://arxiv.org/abs/2206.08697

[2] Bộ Giáo dục và Đào tạo (2020). *Thông tư số 27/2020/TT-BGDĐT ngày 04/9/2020 ban hành Quy định đánh giá học sinh tiểu học*. Hà Nội.

[3] Chính phủ nước Cộng hòa xã hội chủ nghĩa Việt Nam (2023). *Nghị định số 13/2023/NĐ-CP ngày 17/4/2023 về bảo vệ dữ liệu cá nhân*. Hà Nội.

[4] Cormack, G. V., Clarke, C. L. A., & Buettcher, S. (2009). *Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods*. In Proceedings of the 32nd International ACM SIGIR Conference on Research and Development in Information Retrieval (SIGIR '09), pp. 758–759.

[5] Google AI for Developers (2025). *Gemini API Documentation — Text Embeddings, Multimodal Vision and Structured Tool Calling*. https://ai.google.dev/gemini-api/docs

[6] Google LLC (2024). *Flutter Documentation — App Architecture and Declarative Routing*. https://docs.flutter.dev

[7] Lewis, P., Perez, E., Piktus, A., Petroni, F., Karpukhin, V., Goyal, N., Küttler, H., Lewis, M., Yih, W., Rocktäschel, T., Riedel, S., & Kiela, D. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*. In Advances in Neural Information Processing Systems (NeurIPS 2020), vol. 33, pp. 9459–9474.

[8] NestJS Team (2024). *NestJS Documentation — A Progressive Node.js Framework for Building Efficient and Scalable Server-Side Applications*. https://docs.nestjs.com

[9] PostgreSQL Global Development Group & pgvector Contributors (2024). *PostgreSQL 16 Documentation & pgvector: Open-source Vector Similarity Search for Postgres*. https://www.postgresql.org/docs/16/ và https://github.com/pgvector/pgvector

[10] Prisma Data, Inc. (2024). *Prisma ORM Documentation*. https://www.prisma.io/docs

[11] Socket.IO Contributors (2024). *Socket.IO v4 Documentation*. https://socket.io/docs/v4/

[12] Taskforce.sh Inc. (2024). *BullMQ Documentation — Message Queue and Batch Processing for Node.js and Redis*. https://docs.bullmq.io

[13] Ultralytics (2024). *YOLO11: Real-Time Object Detection and Pose Estimation Models*. https://docs.ultralytics.com/models/yolo11/

[14] Vercel Inc. (2024). *Next.js 14 Documentation (App Router)*. https://nextjs.org/docs
