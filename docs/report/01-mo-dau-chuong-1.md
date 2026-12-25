# CHƯƠNG 1. TỔNG QUAN

## 1.1 Lý do chọn đề tài và Giới thiệu chung

Trong tiến trình chuyển đổi số ngành giáo dục tại Việt Nam, việc kết nối thông tin kịp thời, chính xác và minh bạch giữa Nhà trường, Giáo viên, Nhân viên y tế học đường, Phụ huynh và Học sinh đóng vai trò then chốt đối với chất lượng giảng dạy, chăm sóc bán trú và bảo vệ an toàn học sinh. Tuy nhiên, tại nhiều cơ sở giáo dục phổ thông – đặc biệt là các trường Tiểu học tổ chức học 2 buổi/ngày bán trú – các nghiệp vụ cốt lõi như quản lý hồ sơ lớp học, điểm danh hằng ngày, tiếp nhận đơn xin nghỉ học, báo cắt cơm bán trú, quản lý phiếu dặn uống thuốc, nhập sổ đánh giá và gửi thông báo vẫn diễn ra rời rạc giữa sổ giấy, bảng tính thủ công và các nhóm nhắn tin không chuyên biệt.

Thực trạng vận hành phân mảnh này làm phát sinh bốn hạn chế nghiêm trọng: thứ nhất là độ trễ cao trong việc báo vắng, phản hồi tình hình học tập – ăn ngủ bán trú và cảnh báo sự cố an toàn học đường đến phụ huynh và Ban Giám Hiệu; thứ hai là nguy cơ sai sót, thiếu minh bạch khi điều chỉnh điểm đánh giá định kỳ hoặc thất lạc thông tin xác nhận của phụ huynh trong các nhóm chat đại trà; thứ ba là rủi ro rò rỉ dữ liệu cá nhân nhạy cảm của trẻ em khi thiếu cơ chế phân quyền chặt chẽ, làm mờ khuôn mặt trên luồng camera và nhật ký kiểm toán truy vết theo Nghị định 13/2023/NĐ-CP của Chính phủ về bảo vệ dữ liệu cá nhân [3]; thứ tư là phụ huynh và giáo viên mất nhiều thời gian tra cứu các văn bản quy chế, thực đơn, lịch thi và hướng dẫn đánh giá Tiểu học theo Thông tư 27/2020/TT-BGDĐT [2] vốn nằm rải rác trong nhiều tập tin văn bản khác nhau.

Xuất phát từ nhu cầu thực tiễn đó, em lựa chọn thực hiện đề tài **“Classo – Nền tảng quản lý trường học và sổ liên lạc điện tử đa trường tích hợp AI RAG”**. Hệ thống được thiết kế theo mô hình phần mềm dạng dịch vụ đa trường (Multi-tenant SaaS), vận hành đồng bộ đa nền tảng (Web và Mobile), kết hợp giao tiếp thời gian thực, dịch vụ thị giác máy tính AI 2 tầng giám sát an toàn lớp học – sân chơi, cùng trợ lý hỏi đáp trí tuệ nhân tạo áp dụng kỹ thuật tăng cường truy xuất tạo sinh (Retrieval-Augmented Generation – RAG) có tiền lọc quyền truy cập và che giấu dữ liệu định danh cá nhân (Personally Identifiable Information – PII Masking). Toàn bộ hệ thống được kiểm chứng trên bộ dữ liệu mô phỏng thực tế của **Trường Tiểu học Kim Đồng (mã trường TH-KD, Khối 1–5)**.

## 1.2 Tổng quan các nghiên cứu và giải pháp liên quan

Tại Việt Nam và quốc tế, các giải pháp số hóa quản lý giáo dục đã phát triển qua nhiều thế hệ nhưng vẫn tồn tại những khoảng trống kỹ thuật đáng kể khi áp dụng cho trường Tiểu học bán trú hiện đại:

- **Các nền tảng quản trị học vụ truyền thống (như vnEdu, SMAS, eNetViet):** Các hệ thống này đáp ứng tốt nhu cầu tổng hợp báo cáo theo biểu mẫu ngành giáo dục, tuy nhiên giao diện nhập liệu thường nặng nề, thiếu trải nghiệm nhập điểm nhanh bằng bàn phím cho giáo viên, thiếu sự đồng bộ tức thì hai chiều giữa đơn xin nghỉ học – sổ điểm danh – báo cắt cơm bán trú và chưa hỗ trợ đầy đủ các nghiệp vụ y tế học đường (phiếu dặn uống thuốc có duyệt của Y tế trường) hay quản trị camera lớp học phân quyền theo khung giờ.
- **Các nhóm trao đổi trên ứng dụng nhắn tin đại trà (như Zalo, Messenger):** Dù có độ phổ cập cao, các công cụ này không tách biệt dữ liệu theo vai trò, dễ trôi thông báo quan trọng (không thống kê được phụ huynh nào đã đọc/xác nhận), không tạo lập được hồ sơ số học tập có cấu trúc và tiềm ẩn rủi ro lộ số điện thoại, hình ảnh trẻ em trái với yêu cầu bảo vệ dữ liệu cá nhân [3].
- **Các hướng nghiên cứu ứng dụng AI và Thị giác máy tính trong giáo dục:** Kỹ thuật RAG [7] kết hợp tìm kiếm lai giữa ngữ nghĩa vector và từ khóa [4] đã chứng minh hiệu quả vượt trội trong việc giảm ảo giác (Hallucination) của mô hình ngôn ngữ lớn (LLM) trên tài liệu nội bộ, nhưng việc sử dụng chatbot công cộng trực tiếp lại tiềm ẩn nguy cơ lộ dữ liệu nhạy cảm nếu không có lớp tiền lọc phân quyền trong cơ sở dữ liệu (`pgvector` [9]) và cơ chế che giấu PII trước khi gọi API LLM [5]. Trong bài toán giám sát an toàn học đường qua camera CCTV, các mô hình ước lượng khung xương người thời gian thực như YOLO11-pose [13] kết hợp thuật toán theo dõi đa đối tượng BoT-SORT [1] mở ra khả năng phát hiện xô xát, té ngã theo luật động học chuẩn hóa ngay tại biên mà không cần nhận diện danh tính khuôn mặt học sinh.

Kế thừa các kết quả nghiên cứu trên, Classo kết hợp đồng bộ kiến trúc đa trường an toàn, bộ nghiệp vụ Tiểu học bán trú chuyên sâu, trợ lý AI RAG phân tầng theo vai trò có che giấu PII và dịch vụ AI Camera 2 tầng bảo vệ quyền riêng tư trẻ em trong cùng một kho mã nguồn thống nhất.

## 1.3 Khảo sát hiện trạng

Qua khảo sát quy trình vận hành thực tế tại các trường Tiểu học dạy 2 buổi/ngày bán trú (mô phỏng theo cơ cấu **Trường Tiểu học Kim Đồng** với 05 khối lớp từ Khối 1 đến Khối 5, 06 lớp học `1A1`–`5A2`, Ban Giám Hiệu, Giáo viên chủ nhiệm, Giáo viên bộ môn chuyên biệt, Cán bộ Y tế trường học và Phụ huynh), có bốn nhóm điểm nghẽn nổi bật cần số hóa:

1. **Quản trị học vụ và đánh giá theo Thông tư 27/2020/TT-BGDĐT còn thủ công:** Việc lập danh sách học sinh, phân công giáo viên chủ nhiệm – giáo viên bộ môn (Tiếng Anh, Tin học, Thể dục, Âm nhạc, Mỹ thuật), tổng hợp đánh giá thường xuyên – định kỳ (kết hợp nhận xét và điểm kiểm tra định kỳ thang 10) trên các bảng tính rời tốn nhiều thời gian, dễ sai lệch khi khóa sổ cuối kỳ và thiếu dấu vết kiểm toán khi chỉnh sửa điểm.
2. **Đứt gãy thông tin giữa chuyên cần, đơn xin nghỉ và bếp ăn bán trú:** Phụ huynh thường nhắn tin xin nghỉ học qua ứng dụng chat cá nhân khiến giáo viên chủ nhiệm phải tự ghi chép lại vào sổ điểm danh và báo miệng sang bộ phận bếp ăn để cắt suất cơm. Nếu báo muộn sau 08:00 sáng hoặc bỏ sót hồ sơ dị ứng thực phẩm của học sinh, nhà trường dễ thất thoát suất ăn hoặc mất an toàn thực phẩm.
3. **Thiếu kênh đối soát minh bạch cho thông báo, phiếu đồng ý, y tế và học phí:** Khi nhà trường tổ chức dã ngoại, khám sức khỏe định kỳ, thu tiền ăn bán trú hoặc nhận gửi thuốc uống buổi trưa cho học sinh, việc phát giấy ký tay và ghi sổ tay dễ thất lạc, khó thống kê nhanh danh sách phụ huynh chưa phản hồi và thiếu xác nhận của cán bộ Y tế trường học theo quy trình an toàn 3 Đúng.
4. **Hạn chế trong giám sát an toàn không gian học đường và tra cứu quy chế:** Camera lớp học/sân chơi hiện nay chủ yếu chỉ lưu hình thụ động để xem lại sau khi sự cố đã xảy ra, chưa có cảnh báo sớm xô xát hay cơ chế chia sẻ có kiểm soát cho phụ huynh theo khung giờ học (tự ẩn giờ ngủ trưa). Đồng thời, phụ huynh phải hỏi lặp đi lặp lại giáo viên về nội quy, lịch thi, thực đơn và quy định bán trú.

## 1.4 Nhiệm vụ của đồ án

Nhiệm vụ trọng tâm của đồ án là phân tích, thiết kế, cài đặt, kiểm thử và đóng gói hoàn chỉnh nền tảng **Classo** theo mô hình kho mã nguồn hợp nhất (Monorepo), giải quyết trọn vẹn từ cơ sở dữ liệu đa trường, dịch vụ hậu đài, dịch vụ thị giác máy tính đến ứng dụng Web và di động.

### 1.4.1 Mục đích nghiên cứu

Hệ thống Classo được xây dựng nhằm đạt bốn mục tiêu kỹ thuật và nghiệp vụ cụ thể:

- **Số hóa quản trị đa trường và bảo vệ dữ liệu trẻ em:** Thiết kế cơ sở dữ liệu PostgreSQL 16 gồm **34 bảng dữ liệu** áp dụng chiến lược cột phân tách đa trường (`school_id`) theo Nguyên tắc Mỏ neo; kết hợp xác thực JWT, băm mật khẩu Argon2, kiểm soát truy cập kép RBAC (06 vai trò gồm cả `SCHOOL_NURSE`) – ABAC, giới hạn tần suất yêu cầu và nhật ký kiểm toán (`audit_logs`) tuân thủ Nghị định 13/2023/NĐ-CP [3].
- **Tối ưu hóa toàn diện nghiệp vụ Tiểu học bán trú và đánh giá:** Triển khai điểm danh 1-chạm kèm cảnh báo vắng mặt thời gian thực; phê duyệt đơn xin nghỉ học tự động đồng bộ sổ điểm danh; sổ điểm điện tử thao tác bàn phím tốc độ cao (Zero-Lag) chuẩn Thông tư 27/2020/TT-BGDĐT [2] có khóa sổ theo kỳ và bắt buộc nhập lý do sửa điểm; cùng các phân hệ chuyên sâu: **Camera Lớp học & AI An toàn 2 tầng**, **Xác nhận đã đọc thông báo**, **Phiếu đồng ý điện tử**, **Học phí đối soát VietQR**, **Phiếu dặn uống thuốc có Y tế trường duyệt** và **Báo cắt cơm trước 08:00 – Hồ sơ dị ứng thực phẩm**.
- **Xây dựng giao tiếp thời gian thực và đồng bộ đa nền tảng:** Triển khai hộp thư thông báo phân cấp, bảng tin trường học, trò chuyện thời gian thực lớp học/1-1 qua WebSocket và đồng bộ đầy đủ giữa ứng dụng Web Next.js 14 (**38 trang**) với ứng dụng di động Flutter hỗ trợ lưu đệm ngoại tuyến và thông báo đẩy FCM.
- **Tích hợp Trợ lý AI giáo dục có kiểm soát (Classo AI RAG):** Xây dựng kho tri thức vector (`pgvector`) gồm **18 bộ tài liệu phân tầng theo vai trò – khối – lớp**, cài đặt tìm kiếm lai có tiền lọc quyền trong SQL (Pre-Filtered Hybrid Search), che giấu thông tin cá nhân (PII Masking) trước khi gửi mô hình ngôn ngữ lớn và gọi **14 công cụ** tra cứu dữ liệu cấu trúc đúng phân quyền.

### 1.4.2 Ý nghĩa khoa học và thực tiễn

- **Về mặt thực tiễn đối với Nhà trường và Giáo viên:** Tự động hóa các tác vụ lặp lại (nhập/xuất Excel hàng loạt qua BullMQ, điểm danh 1-chạm, tổng hợp suất ăn bán trú, đối soát học phí VietQR tự động), giảm thiểu sai sót hành chính và nâng cao năng lực phát hiện sớm sự cố an toàn học đường trên giao diện tập trung.
- **Về mặt thực tiễn đối với Phụ huynh và Học sinh:** Cung cấp bức tranh tức thời và minh bạch về chuyên cần, kết quả học tập, thực đơn – dinh dưỡng, lịch uống thuốc, phiếu đồng ý và thời khóa biểu trên cả trình duyệt lẫn điện thoại; hỗ trợ hỏi đáp quy chế nhanh chóng qua Trợ lý AI mà vẫn đảm bảo tuyệt đối quyền riêng tư của trẻ em.
- **Về mặt khoa học và đào tạo:** Đồ án minh chứng khả năng tích hợp thực tế các kỹ thuật phần mềm hiện đại (kiến trúc Multi-tenant, Event-driven WebSocket/BullMQ, Pre-Filtered Hybrid RAG kèm PII Masking, và AI Vision 2 tầng YOLO11-pose + VLM làm mờ mặt tại biên) trong một sản phẩm phần mềm hoàn chỉnh có kiểm thử tự động và sẵn sàng đóng gói triển khai.

## 1.5 Đối tượng, phương pháp và phạm vi nghiên cứu

### 1.5.1 Đối tượng và khách thể nghiên cứu

- **Đối tượng nghiên cứu:** Kiến trúc phần mềm, mô hình dữ liệu đa trường, giao thức thời gian thực, kỹ thuật AI RAG bảo vệ quyền riêng tư và quy trình thị giác máy tính 2 tầng trong hệ thống quản lý trường học và sổ liên lạc điện tử Classo.
- **Khách thể nghiên cứu:** Các nhóm người dùng trực tiếp vận hành trong nhà trường (định nghĩa tại kiểu liệt kê `Role` trong `Classo-Backend/prisma/schema.prisma`):
  - **Ban Giám Hiệu / Quản trị viên trường (`SCHOOL_ADMIN`):** Quản trị niên khóa, học kỳ, khối lớp, giáo viên, học sinh, phân công giảng dạy, thời khóa biểu, lịch thi, thông báo, khóa sổ điểm, nhật ký kiểm toán, kho tri thức AI RAG, trung tâm Camera AI, học phí VietQR và tổng hợp bán trú.
  - **Giáo viên (`TEACHER` — GVCN và GV Bộ môn):** Điểm danh hằng ngày, duyệt đơn xin nghỉ học, nhập sổ điểm – nhận xét, giao bài tập, theo dõi phiếu đồng ý, chốt cắt cơm bán trú, ghi cữ uống thuốc, gửi thông báo và nhắn tin với phụ huynh.
  - **Cán bộ Y tế trường học (`SCHOOL_NURSE`):** Tiếp nhận, thẩm định chuyên môn và phê duyệt phiếu dặn uống thuốc kèm đơn bác sĩ, ghi nhận nhật ký cho uống thuốc theo quy chuẩn 3 Đúng và theo dõi hồ sơ dị ứng thực phẩm.
  - **Phụ huynh (`PARENT`):** Theo dõi chuyên cần, bảng điểm, tóm tắt tuần, nộp đơn nghỉ học, xác nhận thông báo, ký phiếu đồng ý điện tử, tra cứu/quét VietQR học phí, gửi phiếu dặn thuốc, báo cắt cơm trước 08:00, xem camera lớp học đúng khung giờ cho phép, trò chuyện với giáo viên và hỏi đáp Trợ lý AI.
  - **Học sinh (`STUDENT`):** Tra cứu thời khóa biểu, bảng điểm riêng tư, đánh dấu hoàn thành bài tập về nhà, xem lịch thi, cập nhật bảng tin và sử dụng Trợ lý AI học tập.
  - *(Hệ thống cũng dự phòng vai trò `SUPER_ADMIN` ở tầng cơ sở dữ liệu cho quản trị viên vận hành đa trường cấp nền tảng).*

### 1.5.2 Phương pháp và phạm vi nghiên cứu

- **Phương pháp nghiên cứu:**
  - *Khảo sát nghiệp vụ và văn bản pháp quy:* Nghiên cứu quy trình trường Tiểu học bán trú, Thông tư 27/2020/TT-BGDĐT [2] về đánh giá học sinh tiểu học và Nghị định 13/2023/NĐ-CP [3] về bảo vệ dữ liệu cá nhân.
  - *Phân tích thiết kế hướng đối tượng (UML):* Xây dựng biểu đồ Use Case, biểu đồ Lớp, sơ đồ thực thể liên kết (ERD), biểu đồ Hoạt động và biểu đồ Tuần tự cho các luồng nghiệp vụ trọng tâm.
  - *Nghiên cứu công nghệ và thực nghiệm kiểm chứng:* Cài đặt toàn bộ hệ thống theo quy trình phát triển lặp (Sprint), kiểm chứng bằng kiểm thử đơn vị và cách ly đa trường (Jest), kiểm thử giao diện đầu cuối (Playwright), kiểm thử ứng dụng di động (Flutter Test) và thực nghiệm chạy suy luận GPU trên video CCTV thực tế.
- **Phạm vi nghiên cứu:** Đề tài hoàn thiện trọn bộ 05 thành phần trong cùng một Monorepo:
  1. **Dịch vụ hậu đài (`Classo-Backend`):** 21 module nghiệp vụ, 25 bộ điều khiển với 135 điểm cuối RESTful API (tiền tố `/api/v1`) và 01 cổng WebSocket `/realtime`.
  2. **Ứng dụng Web (`Classo-Frontend`):** 38 trang giao diện Next.js 14 phân luồng riêng theo từng vai trò, tích hợp giao tiếp thời gian thực và Trợ lý AI RAG.
  3. **Ứng dụng di động (`Classo-Mobile`):** Ứng dụng Flutter đa nền tảng (Android/iOS) đồng bộ dữ liệu, hỗ trợ lưu đệm ngoại tuyến và cấu hình thông báo đẩy FCM.
  4. **Dịch vụ Thị giác máy tính (`Classo-Vision`):** Dịch vụ Python FastAPI 2 tầng (`YOLO11s-pose + BoT-SORT + Face Blur NĐ 13 + Gemini Vision`) kết nối webhook bảo mật về Backend.
  5. **Hạ tầng đóng gói (`Classo-Infra`):** Cấu hình Docker Compose (phát triển và sản xuất) kèm PostgreSQL 16 (`pgvector`), Redis 7 và Nginx Reverse Proxy.

Các tích hợp thương mại ngoài phạm vi đồ án như hợp đồng kết nối trực tiếp tài khoản ngân hàng thật, thiết bị định vị GPS xe buýt đưa đón và đồng bộ hai chiều API cơ sở dữ liệu ngành (EMIS/SMAS) được phân tích trong mục hướng phát triển ở Chương 4.

## 1.6 Tổng quan công nghệ và nền tảng sử dụng

### 1.6.1 Ngôn ngữ TypeScript và Framework NestJS (Backend)

TypeScript (phiên bản 5.4) bổ sung hệ thống kiểm tra kiểu tĩnh cho JavaScript, giúp phát hiện sớm lỗi không khớp hợp đồng dữ liệu trên các dự án quy mô lớn. **NestJS 10** [8] là framework phía máy chủ trên nền Node.js áp dụng kiến trúc phân tách theo module và cơ chế tiêm phụ thuộc (Dependency Injection). Trong Classo, `Classo-Backend` tổ chức **21 module nghiệp vụ độc lập**, sử dụng `class-validator` và `zod` kiểm tra tính hợp lệ dữ liệu đầu vào, `argon2` băm mật khẩu an toàn, `@nestjs/jwt` xác thực phiên, `exceljs` xử lý tập tin Excel và `@nestjs/swagger` tự động xuất tài liệu OpenAPI tại `/api/docs`.

### 1.6.2 Framework Next.js 14, React 18 và Hệ sinh thái giao diện (Frontend Web)

`Classo-Frontend` sử dụng **Next.js 14.2** (App Router) kết hợp **React 18.3** và **TypeScript** [14], tối ưu hóa phân luồng bố cục riêng biệt cho từng cổng (`/admin/*`, `/teacher/*`, `/parent/*`, `/student`, `/feed`, `/chat`). Giao diện được xây dựng với **Tailwind CSS 3.4**, bộ thành phần truy cập **Radix UI**, biểu tượng **Lucide React**, hiệu ứng **Framer Motion**, quản lý trạng thái máy chủ và bộ đệm bằng **TanStack Query 5** cùng **Zustand**, bảng dữ liệu **TanStack Table 8** và xác thực biểu mẫu **React Hook Form + Zod**.

### 1.6.3 Ngôn ngữ Dart và Framework Flutter (Mobile App)

`Classo-Mobile` sử dụng ngôn ngữ **Dart** và framework **Flutter** [6] biên dịch giao diện gốc đa nền tảng Android và iOS từ một mã nguồn duy nhất. Ứng dụng áp dụng kiến trúc phân tầng (Domain – Data – UI), định tuyến khai báo bằng `go_router` với thanh điều hướng giữ trạng thái (`StatefulShellRoute.indexedStack`), gói `http` giao tiếp REST API, `intl` định dạng tiếng Việt và `shared_preferences` lưu trữ phiên và dữ liệu ngoại tuyến.

### 1.6.4 PostgreSQL 16 (`pgvector`), Prisma ORM và Redis 7 (BullMQ)

- **PostgreSQL 16 tích hợp `pgvector` [9]:** Đảm bảo toàn vẹn giao dịch ACID, hỗ trợ trường bán cấu trúc `JSONB`, tìm kiếm toàn văn (`tsvector` + GIN) và lưu trữ vector 768 chiều kèm chỉ mục HNSW ngay trong cùng một cơ sở dữ liệu quan hệ mà không cần triển khai thêm hệ quản trị vector độc lập.
- **Prisma ORM 5.14 [10]:** Khai báo tập trung lược đồ **34 bảng dữ liệu** tại `prisma/schema.prisma`, quản lý các phiên bản di trú (Migration) có kiểm soát và sinh kiểu dữ liệu TypeScript an toàn truy vấn.
- **Redis 7 và BullMQ [12]:** Đảm nhiệm 04 hàng đợi tác vụ nền bất đồng bộ (nhập Excel hàng loạt, cảnh báo điểm danh, phân phối thông báo diện rộng và nạp/nhúng tài liệu AI RAG), giúp giải phóng luồng xử lý HTTP chính.

### 1.6.5 Giao tiếp thời gian thực Socket.io và Thông báo đẩy (FCM)

Hệ thống sử dụng **Socket.io v4** [11] tạo kênh kết nối hai chiều độ trễ thấp trên không gian tên `/realtime` có xác thực JWT ngay tại pha bắt tay kết nối, phân tách phòng theo trường, lớp, người dùng và phòng trò chuyện. Đối với ứng dụng di động ở chế độ nền, Backend quản lý bảng mã thiết bị `device_tokens` và hỗ trợ gửi thông báo đẩy qua **Firebase Cloud Messaging (FCM)**.

### 1.6.6 Google Gemini API và Bộ công cụ Thị giác máy tính (`YOLO11-pose`, `BoT-SORT`)

- **Google Gemini API [5]:** Phục vụ ba tác vụ cốt lõi gồm tạo vector ngữ nghĩa 768 chiều cho tài liệu quy chế, sinh câu trả lời tiếng Việt kèm trích dẫn nguồn (mô hình **Gemini 3.5 Flash Lite** có cơ chế tự động thử lại/dự phòng) và phân tích lưới ảnh (Contact Sheet) ở Tầng 2 của phân hệ Camera AI.
- **YOLO11s-pose [13] và BoT-SORT [1]:** Chạy trên Python 3.12 + PyTorch CUDA (GPU RTX 3050) trong dịch vụ `Classo-Vision` (FastAPI), thực hiện ước lượng 17 khớp xương cơ thể thời gian thực, giữ ổn định định danh đối tượng qua các khung hình, làm mờ khuôn mặt bằng 5 khớp đầu và phát hiện sớm hành vi xô xát, té ngã.

### 1.6.7 Công cụ quản lý Monorepo, Đóng gói và Kiểm thử tự động

Hệ thống sử dụng `pnpm workspace` quản lý Monorepo, **Docker** và **Docker Compose** (đa tầng không dùng quyền `root`) kèm **Nginx Reverse Proxy** điều phối HTTP và WebSocket Upgrade. Chất lượng phần mềm được kiểm chứng đồng bộ bằng **Jest** (14 bộ kiểm thử Backend, 59 kịch bản), **Next.js Build** (38/38 trang) + **Playwright** (03 kịch bản E2E), **Flutter Test** (04 bộ kiểm thử, 06 kịch bản) và thực nghiệm chạy GPU trên bộ video CCTV thực tế.

## 1.7 Cấu trúc đồ án

Ngoài phần mở đầu, các danh mục, tài liệu tham khảo và phụ lục, nội dung chính của báo cáo được tổ chức thành 04 chương như sau:

- **Chương 1. TỔNG QUAN:** Trình bày lý do chọn đề tài, tổng quan các nghiên cứu và giải pháp liên quan, khảo sát hiện trạng trường Tiểu học bán trú, nhiệm vụ – mục tiêu – ý nghĩa nghiên cứu, đối tượng – phương pháp – phạm vi, các công nghệ sử dụng và cấu trúc đồ án.
- **Chương 2. CƠ SỞ LÝ THUYẾT:** Trình bày các nền tảng lý thuyết cốt lõi được áp dụng trong hệ thống gồm kiến trúc đa trường và bảo vệ dữ liệu trẻ em theo Nghị định 13/2023/NĐ-CP, kiến trúc Monorepo NestJS/Prisma theo Nguyên tắc Mỏ neo, hàng đợi BullMQ và WebSocket, kiến trúc Web Next.js và Mobile Flutter, kỹ thuật AI RAG kết hợp tìm kiếm lai tiền lọc quyền và che giấu PII, cùng lý thuyết giám sát an toàn thị giác máy tính 2 tầng YOLO11-pose + BoT-SORT + VLM.
- **Chương 3. KẾT QUẢ THỰC NGHIỆM:** Trình bày đầy đủ hồ sơ phân tích thiết kế hệ thống (biểu đồ Use Case, biểu đồ Lớp, sơ đồ ERD 34 bảng chia 2 phân lớp rõ nét, biểu đồ Hoạt động/Tuần tự, thiết kế 135 RESTful API và WebSocket), môi trường cài đặt – đóng gói Docker – kết quả kiểm thử tự động, và minh họa trực quan toàn bộ giao diện thực nghiệm trên Web, Mobile và AI Camera.
- **Chương 4. KẾT LUẬN VÀ KIẾN NGHỊ:** Tổng kết các kết quả đã đạt được, đánh giá trung thực những hạn chế còn tồn tại và đề xuất các hướng mở rộng thực tiễn cho hệ thống trong tương lai.
