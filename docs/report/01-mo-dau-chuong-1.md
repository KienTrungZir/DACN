# PHẦN MỞ ĐẦU & CHƯƠNG 1: TỔNG QUAN

---

## TRANG BÌA

**BỘ GIÁO DỤC VÀ ĐÀO TẠO**  
**TRƯỜNG ĐẠI HỌC CÔNG NGHỆ TP. HỒ CHÍ MINH (HUTECH)**

**BÁO CÁO ĐỒ ÁN CHUYÊN NGÀNH**

**CLASSO – NỀN TẢNG QUẢN LÝ TRƯỜNG HỌC VÀ SỔ LIÊN LẠC ĐIỆN TỬ ĐA TRƯỜNG TÍCH HỢP AI RAG**

- **Ngành:** CÔNG NGHỆ THÔNG TIN
- **Giảng viên hướng dẫn:** ThS. Nguyễn Huy Cường
- **Nhóm sinh viên thực hiện:**

| Họ và tên | Lớp | MSSV |
|---|---|---|
| Lê Trung Kiên | 23DTHA6 | 2380601123 |
| Đặng Tấn Đạt | 23DTHA6 | 2380600411 |

*TP. Hồ Chí Minh, 2026*

---

## LỜI CẢM ƠN

Lời đầu tiên, nhóm chúng em xin gửi lời cảm ơn chân thành và sâu sắc nhất đến ThS. Nguyễn Huy Cường, người đã trực tiếp hướng dẫn, góp ý và đồng hành cùng nhóm chúng em trong suốt quá trình thực hiện Đồ án Chuyên ngành.

Nhờ những định hướng kịp thời về kiến trúc phần mềm, thiết kế cơ sở dữ liệu và quy trình phát triển ứng dụng thực tế từ Thầy, nhóm chúng em đã từng bước giải quyết được các bài toán phức tạp về cách ly dữ liệu đa trường, bảo vệ dữ liệu học sinh, đồng bộ thời gian thực và tích hợp trí tuệ nhân tạo có kiểm soát vào hệ thống giáo dục.

Mặc dù nhóm chúng em đã nỗ lực nghiên cứu, cài đặt và kiểm thử kỹ lưỡng, nhưng do giới hạn về thời gian và kinh nghiệm thực tiễn, đồ án khó tránh khỏi những thiếu sót nhất định. Nhóm chúng em rất mong tiếp tục nhận được các ý kiến nhận xét, đóng góp quý báu từ quý Thầy Cô để sản phẩm ngày càng hoàn thiện hơn.

Một lần nữa, nhóm chúng em xin bày tỏ lòng biết ơn sâu sắc đến Thầy và quý Thầy Cô Khoa Công nghệ Thông tin – Trường Đại học Công nghệ TP. Hồ Chí Minh. Kính chúc quý Thầy Cô luôn dồi dào sức khỏe và đạt nhiều thành công trong sự nghiệp giảng dạy và nghiên cứu.

---

## NHẬN XÉT & ĐÁNH GIÁ CỦA GIẢNG VIÊN HƯỚNG DẪN

Qua quá trình học tập và thực hiện đồ án, Giảng viên hướng dẫn có một số nhận xét, đánh giá như sau:

1. **Quá trình học tập và thực hiện đồ án:**
   ....................................................................................................................................
   ....................................................................................................................................

2. **Chất lượng báo cáo và sản phẩm phần mềm:**
   ....................................................................................................................................
   ....................................................................................................................................

3. **Đánh giá chung:**
   ....................................................................................................................................
   ....................................................................................................................................

- **Kết quả đạt được:**
- **Điểm đánh giá việc thực hiện báo cáo:** ........... / 10

*TP. Hồ Chí Minh, ngày ... tháng ... năm 2026*  
**GIẢNG VIÊN HƯỚNG DẪN**  
*(Ký và ghi rõ họ tên)*  

**ThS. Nguyễn Huy Cường**

---

## LỜI MỞ ĐẦU

### 1. Lý do chọn đề tài

Trong tiến trình chuyển đổi số ngành giáo dục tại Việt Nam, việc kết nối thông tin kịp thời và minh bạch giữa Nhà trường, Giáo viên, Phụ huynh và Học sinh đóng vai trò then chốt đối với chất lượng giảng dạy và sự an toàn của học sinh. Tuy nhiên, tại nhiều cơ sở giáo dục phổ thông hiện nay, các nghiệp vụ cốt lõi như quản lý hồ sơ lớp học, điểm danh hằng ngày, tiếp nhận đơn xin nghỉ học, nhập sổ điểm và gửi thông báo vẫn diễn ra rời rạc giữa sổ giấy, bảng tính rời và các nhóm nhắn tin không chuyên biệt.

Thực trạng này làm phát sinh ba hạn chế lớn: thứ nhất là độ trễ cao trong việc báo vắng và phản hồi tình hình học tập của học sinh đến phụ huynh; thứ hai là nguy cơ sai sót, thiếu minh bạch khi sửa điểm hoặc thất lạc thông tin trong các nhóm chat đại trà; thứ ba là rủi ro rò rỉ dữ liệu cá nhân của trẻ em khi thiếu cơ chế phân quyền chặt chẽ và nhật ký truy vết theo Nghị định 13/2023/NĐ-CP của Chính phủ về bảo vệ dữ liệu cá nhân [1]. Bên cạnh đó, phụ huynh và học sinh thường gặp khó khăn khi tra cứu nhanh các văn bản quy chế nội bộ của nhà trường (quy định đánh giá, nội quy, học bổng, lịch thi) vốn nằm rải rác trong nhiều tập tin văn bản khác nhau.

Xuất phát từ nhu cầu thực tiễn đó, nhóm chúng em lựa chọn thực hiện đề tài **“Classo – Nền tảng quản lý trường học và sổ liên lạc điện tử đa trường tích hợp AI RAG”**. Hệ thống được định hướng xây dựng theo kiến trúc phần mềm dạng dịch vụ đa trường (Multi-tenant SaaS), hỗ trợ đồng bộ đa nền tảng (Web và Mobile), kết hợp giao tiếp thời gian thực và trợ lý hỏi đáp trí tuệ nhân tạo áp dụng kỹ thuật tăng cường truy xuất tạo sinh (Retrieval-Augmented Generation – RAG) có kiểm soát quyền truy cập và che giấu dữ liệu định danh cá nhân (Personally Identifiable Information – PII Masking).

### 2. Mục đích nghiên cứu

Hệ thống Classo được xây dựng nhằm giải quyết các mục tiêu cụ thể sau:

- **Số hóa quản trị đa trường an toàn:** Xây dựng kiến trúc cơ sở dữ liệu đa trường (Multi-tenant) cho phép nhiều trường học cùng vận hành trên một hệ thống nhưng cô lập tuyệt đối dữ liệu theo mã định danh trường (`school_id`), đáp ứng nghiệp vụ quản lý niên khóa, học kỳ, khối lớp, môn học, giáo viên, học sinh và nhập/xuất danh sách Excel hàng loạt.
- **Tối ưu hóa nghiệp vụ học tập, bán trú và đánh giá Tiểu học:** Cung cấp quy trình điểm danh 1-chạm kèm cảnh báo thời gian thực, luồng phê duyệt đơn xin nghỉ học trực tuyến tự động đồng bộ vào bảng điểm danh, sổ điểm điện tử thao tác nhanh bằng bàn phím (Zero-Lag) hỗ trợ đánh giá chuẩn Tiểu học theo Thông tư 27/2020/TT-BGDĐT [2] (kết hợp nhận xét định kỳ và điểm nguyên), khóa sổ điểm theo kỳ, nhật ký kiểm toán (Audit Trail), cùng các phân hệ đặc thù bán trú: **Camera Lớp học & AI Giám sát An toàn 2 tầng**, **Phiếu đồng ý điện tử**, **Học phí đối soát VietQR** và **Phiếu dặn uống thuốc có Y tế trường duyệt**.
- **Xây dựng kênh giao tiếp thời gian thực và trải nghiệm đa nền tảng:** Triển khai hộp thư thông báo phân cấp (toàn trường, khối, lớp, cá nhân), bảng tin trường học, nhắn tin thời gian thực theo lớp và 1-1 giữa giáo viên với phụ huynh trên cả ứng dụng Web và ứng dụng di động Flutter hỗ trợ lưu đệm ngoại tuyến (Offline Cache) và thông báo đẩy (Push Notification).
- **Tích hợp Trợ lý AI giáo dục có kiểm soát (Classo AI RAG):** Cho phép quản trị viên nạp tài liệu quy chế của từng trường vào kho tri thức vector (`pgvector`), hỗ trợ phụ huynh và học sinh hỏi đáp tự nhiên kèm trích dẫn nguồn, gọi công cụ tra cứu dữ liệu cá nhân đúng phân quyền (Role-Scoped Tool Calling) và che giấu thông tin cá nhân trước khi gửi tới mô hình ngôn ngữ lớn (Large Language Model – LLM).

### 3. Ý nghĩa của việc nghiên cứu

- **Đối với Ban Giám Hiệu và Giáo viên:** Giảm đáng kể thời gian nhập liệu thủ công nhờ công cụ nhập/xuất Excel hàng loạt, điểm danh 1-chạm và bảng điểm thao tác phím như bảng tính; đồng thời nâng cao tính minh bạch quản trị thông qua cơ chế khóa sổ điểm theo học kỳ và nhật ký kiểm toán chi tiết mọi thao tác nhạy cảm.
- **Đối với Phụ huynh và Học sinh:** Nắm bắt tức thì trạng thái chuyên cần, bảng điểm, nhận xét của giáo viên, thời khóa biểu, bài tập về nhà và lịch thi trên cả trình duyệt lẫn điện thoại di động; dễ dàng nộp đơn xin nghỉ học trực tuyến và tra cứu nhanh quy chế nhà trường thông qua trợ lý AI mà vẫn đảm bảo quyền riêng tư tuyệt đối.
- **Đối với nhóm sinh viên thực hiện:** Đề tài là cơ hội vận dụng tổng hợp kiến thức chuyên ngành vào một hệ thống hoàn chỉnh theo mô hình kho mã nguồn hợp nhất (Monorepo), từ phân tích thiết kế cơ sở dữ liệu quan hệ kết hợp vector, xây dựng dịch vụ hậu đài (Backend) chuẩn phân tầng, phát triển giao diện Web/Mobile hiện đại, viết kiểm thử tự động cho đến đóng gói triển khai bằng Docker.

### 4. Kết cấu đề tài

Ngoài phần Lời mở đầu, Danh mục và Tài liệu tham khảo, nội dung báo cáo được tổ chức thành 04 chương như sau:

- **Chương 1: TỔNG QUAN** — Trình bày khảo sát hiện trạng, nhiệm vụ nghiên cứu, đối tượng và khách thể, phương pháp và phạm vi nghiên cứu, cùng tổng quan các ngôn ngữ, nền tảng và công nghệ sử dụng trong hệ thống Classo.
- **Chương 2: CƠ SỞ LÝ THUYẾT** — Trình bày các nền tảng lý thuyết và kỹ thuật cốt lõi được áp dụng trực tiếp trong mã nguồn gồm kiến trúc đa trường và bảo vệ dữ liệu trẻ em, kiến trúc RESTful API với NestJS/Prisma, xử lý hàng đợi bất đồng bộ BullMQ và WebSocket, kiến trúc Web Next.js và Mobile Flutter, cũng như kỹ thuật AI RAG kết hợp tìm kiếm lai (Hybrid Search) và che giấu PII.
- **Chương 3: THIẾT KẾ HỆ THỐNG VÀ KẾT QUẢ THỰC NGHIỆM** — Trình bày chi tiết phân tích thiết kế hệ thống (biểu đồ Use Case, biểu đồ Lớp, sơ đồ ERD và từ điển dữ liệu **32 bảng**, biểu đồ Hoạt động/Tuần tự gồm cả luồng RAG phân tầng và AI Camera 2 tầng, thiết kế **123 điểm cuối API**), quy trình cài đặt – triển khai – kiểm thử tự động và giao diện thực nghiệm theo từng phân hệ chức năng trên Web, Mobile và dịch vụ AI Vision.
- **Chương 4: KẾT LUẬN VÀ KIẾN NGHỊ** — Tổng kết các kết quả đạt được, đánh giá trung thực những hạn chế còn tồn tại và đề xuất hướng phát triển tiếp theo cho hệ thống.

---

# CHƯƠNG 1: TỔNG QUAN

## 1.1 Khảo sát hiện trạng

Trong hoạt động vận hành của các trường phổ thông hiện nay, công tác quản lý học vụ và phối hợp giữa gia đình với nhà trường đang đối mặt với nhiều bất cập về quy trình và công cụ hỗ trợ:

Thứ nhất, **dữ liệu phân mảnh và thao tác thủ công lặp lại**. Nhiều trường học vẫn quản lý danh sách học sinh, phân công giảng dạy, lịch thi và sổ điểm trên các tập tin bảng tính rời rạc. Khi giáo viên chủ nhiệm hoặc cán bộ học vụ cần tổng hợp báo cáo chuyên cần hoặc học lực toàn trường, việc đối chiếu thủ công tốn nhiều thời gian và dễ phát sinh sai lệch số liệu.

Thứ hai, **độ trễ thông tin chuyên cần và đơn xin nghỉ học**. Khi phụ huynh xin phép cho con nghỉ học qua tin nhắn cá nhân hoặc gọi điện cho giáo viên chủ nhiệm, thông tin không được liên kết tự động với sổ điểm danh ngày hôm đó. Ngược lại, nếu học sinh vắng mặt không phép hoặc đi muộn, phụ huynh thường chỉ biết muộn vào cuối buổi hoặc cuối ngày.

Thứ ba, **thiếu cơ chế bảo mật dữ liệu trẻ em và kiểm toán thao tác**. Việc trao đổi bảng điểm, danh sách số điện thoại phụ huynh qua các nhóm nhắn tin phổ thông tiềm ẩn nguy cơ lộ lọt thông tin cá nhân của học sinh, không đáp ứng yêu cầu phân quyền nghiêm ngặt theo Nghị định 13/2023/NĐ-CP [1]. Đồng thời, khi điểm số bị chỉnh sửa sau khi đã công bố, nhiều hệ thống đơn giản không ghi nhận đầy đủ ai là người sửa, thời điểm sửa, giá trị cũ – mới và lý do chỉnh sửa.

Thứ tư, **khó khăn trong việc tra cứu thông tin và quy chế nội bộ**. Phụ huynh và học sinh thường xuyên lặp lại các câu hỏi về lịch nghỉ lễ, quy định đồng phục, cách tính điểm trung bình, điều kiện học bổng hay lịch kiểm tra dù nhà trường đã ban hành văn bản. Việc sử dụng các chatbot trí tuệ nhân tạo công cộng lại không giải quyết được bài toán này vì chúng không có dữ liệu nội bộ của từng trường và có nguy cơ rò rỉ dữ liệu nhạy cảm nếu gửi trực tiếp thông tin học sinh ra bên ngoài.

Từ thực trạng trên, việc xây dựng một nền tảng quản lý trường học và sổ liên lạc điện tử đa trường tập trung, bảo mật theo từng vai trò, phản hồi theo thời gian thực và tích hợp trợ lý AI RAG có kiểm soát quyền truy cập là yêu cầu cấp thiết và có tính ứng dụng cao.

## 1.2 Nhiệm vụ của việc nghiên cứu

Nhiệm vụ trọng tâm của đề tài là phân tích, thiết kế, cài đặt và kiểm thử hoàn chỉnh hệ thống **Classo** theo mô hình kho mã nguồn hợp nhất (Monorepo), giải quyết trọn vẹn từ hạ tầng cơ sở dữ liệu, dịch vụ hậu đài đến giao diện Web và Mobile. Cụ thể, đề tài thực hiện các nhóm nhiệm vụ chính sau:

1. **Xây dựng nền tảng quản trị trường học đa trường (Trường Tiểu học Kim Đồng):** Thiết kế cơ sở dữ liệu **32 bảng** trên PostgreSQL gắn mã định danh trường (`school_id`), xây dựng cơ chế xác thực JSON Web Token (JWT) kết hợp băm mật khẩu Argon2, phân quyền kiểm soát truy cập theo vai trò (RBAC gồm 06 vai trò kể cả Y tế trường `SCHOOL_NURSE`) và thuộc tính (ABAC); phát triển đầy đủ các phân hệ quản trị học vụ, nhập/xuất Excel BullMQ, Camera lớp học & AI an toàn 2 tầng, Phiếu đồng ý điện tử, Học phí VietQR và Dặn uống thuốc bán trú.
2. **Xây dựng phân hệ nghiệp vụ học tập và đánh giá:** Phát triển chức năng điểm danh 1-chạm kèm cảnh báo vắng mặt thời gian thực; xây dựng quy trình nộp và phê duyệt đơn xin nghỉ học trực tuyến tự động cập nhật trạng thái nghỉ có phép sang bảng điểm danh; thiết kế sổ điểm điện tử hỗ trợ nhập liệu liên tục bằng bàn phím, tự động tính điểm trung bình có trọng số, bắt buộc nhập lý do khi sửa điểm đã lưu, cho phép Ban Giám Hiệu khóa/mở khóa sổ điểm theo kỳ và tra cứu nhật ký kiểm toán.
3. **Xây dựng hệ sinh thái giao tiếp thời gian thực và hỗ trợ học tập:** Triển khai hộp thư thông báo phân cấp (toàn trường, khối, lớp, cá nhân), bảng tin trường học (School Feed), thời khóa biểu tuần, quản lý bài tập về nhà và lịch thi, cùng hệ thống nhắn tin thời gian thực (Chat lớp học và Chat 1-1 riêng tư giữa giáo viên với phụ huynh) qua WebSocket.
4. **Phát triển ứng dụng di động Flutter và đóng gói triển khai:** Xây dựng ứng dụng di động đa nền tảng (`Classo-Mobile`) theo kiến trúc phân tầng, tách biệt giao diện cho cả 4 vai trò, hỗ trợ lưu đệm ngoại tuyến (`shared_preferences`) và đăng ký mã thiết bị nhận thông báo đẩy (FCM); đồng thời đóng gói toàn bộ hệ thống bằng Docker Compose và Nginx Reverse Proxy phục vụ triển khai thử nghiệm.
5. **Nghiên cứu và tích hợp Classo AI RAG:** Xây dựng kho tri thức văn bản đa trường sử dụng `pgvector` trên PostgreSQL, cài đặt thuật toán tìm kiếm lai kết hợp lọc quyền truy cập trước khi tìm kiếm (Pre-Filtered Hybrid Search), bộ che giấu dữ liệu định danh cá nhân (PII Masking) và cơ chế gọi công cụ đúng phân quyền (Role-Scoped Tool Calling) cho các nhóm người dùng.

## 1.3 Đối tượng và khách thể nghiên cứu

- **Đối tượng nghiên cứu:** Kiến trúc và giải pháp kỹ thuật xây dựng nền tảng quản lý trường học và sổ liên lạc điện tử đa trường tích hợp AI RAG (hệ thống Classo), bao gồm cơ sở dữ liệu đa trường, dịch vụ RESTful API/WebSocket, ứng dụng Web, ứng dụng di động và hạ tầng triển khai container.
- **Khách thể nghiên cứu:** Các nhóm người dùng trực tiếp tương tác với hệ thống trong môi trường trường học phổ thông (được định nghĩa trong kiểu liệt kê `Role` tại `Classo-Backend/prisma/schema.prisma`):
  - **Ban Giám Hiệu / Quản trị viên trường (`SCHOOL_ADMIN`):** Quản trị toàn bộ cấu trúc trường học, niên khóa, học kỳ, khối lớp, giáo viên, học sinh, phân công giảng dạy, thời khóa biểu, lịch thi, phát thông báo, khóa sổ điểm, giám sát nhật ký kiểm toán và quản trị kho tri thức AI RAG của trường.
  - **Giáo viên (`TEACHER` — gồm Giáo viên chủ nhiệm và Giáo viên bộ môn):** Thực hiện điểm danh hằng ngày, phê duyệt hoặc từ chối đơn xin nghỉ học của lớp chủ nhiệm, nhập và chỉnh sửa điểm số môn học được phân công, giao bài tập về nhà, nhận/gửi thông báo và trao đổi trực tiếp với phụ huynh.
  - **Phụ huynh (`PARENT`):** Theo dõi tình hình chuyên cần tức thì của con em mình, xem bảng điểm và nhận xét của giáo viên, gửi đơn xin nghỉ học trực tuyến kèm minh chứng, xem thời khóa biểu, nhận thông báo, trao đổi với giáo viên và hỏi đáp với trợ lý AI về tình hình học tập của con cũng như quy chế nhà trường.
  - **Học sinh (`STUDENT`):** Tra cứu thời khóa biểu cá nhân, xem bảng điểm riêng tư của bản thân, theo dõi và đánh dấu hoàn thành bài tập về nhà, xem lịch thi, cập nhật bảng tin/thông báo và sử dụng trợ lý AI hỗ trợ tra cứu lịch học và nội quy.
  - *(Ngoài ra, hệ thống có định nghĩa vai trò `SUPER_ADMIN` ở tầng cơ sở dữ liệu nhằm dự phòng cho quản trị viên cấp nền tảng đa trường).*

## 1.4 Phương pháp và phạm vi nghiên cứu

### 1.4.1 Phương pháp nghiên cứu

- **Phương pháp khảo sát và thu thập tài liệu:** Nghiên cứu quy trình nghiệp vụ thực tế tại trường Tiểu học dạy 2 buổi/ngày bán trú, các quy định về đánh giá học sinh theo Thông tư 27/2020/TT-BGDĐT [2] và yêu cầu pháp lý về bảo vệ dữ liệu cá nhân trẻ em theo Nghị định 13/2023/NĐ-CP [1].
- **Phương pháp phân tích và thiết kế hướng đối tượng:** Sử dụng ngôn ngữ mô hình hóa thống nhất (Unified Modeling Language – UML) để xây dựng biểu đồ ca sử dụng (Use Case), biểu đồ lớp (Class Diagram), sơ đồ thực thể liên kết (Entity-Relationship Diagram – ERD), biểu đồ hoạt động (Activity Diagram) và biểu đồ tuần tự (Sequence Diagram).
- **Phương pháp nghiên cứu công nghệ và thực nghiệm lập trình:** Tìm hiểu tài liệu kỹ thuật chính thức của NestJS, Next.js, Prisma, PostgreSQL (`pgvector`), Redis/BullMQ, Socket.io, Flutter và Google Gemini API; tiến hành cài đặt hoàn chỉnh mã nguồn theo từng chặng phát triển (Sprint) và kiểm chứng bằng kiểm thử đơn vị (Unit Test), kiểm thử cách ly đa trường (Tenant Isolation Test) và kiểm thử đầu cuối (End-to-End Test).

### 1.4.2 Phạm vi nghiên cứu

Đề tài tập trung xây dựng trọn bộ hệ thống **Classo** gồm 04 thành phần chính trong cùng một Monorepo:

1. **Dịch vụ hậu đài (`Classo-Backend`) & AI Vision (`Classo-Vision`):** **20 module nghiệp vụ**, **24 bộ điều khiển (Controller)** với **123 điểm cuối (Endpoint) REST API** mang tiền tố `/api/v1`, **01 cổng WebSocket `/realtime`** và dịch vụ Python **AI Thị giác máy tính 2 tầng** (`YOLO11s-pose + BoT-SORT + Face Blur NĐ 13 + Gemini Vision`).
2. **Ứng dụng Web (`Classo-Frontend`):** 23 trang giao diện phục vụ đầy đủ 04 nhóm người dùng (Ban Giám Hiệu, Giáo viên, Phụ huynh, Học sinh), tích hợp giao tiếp thời gian thực và trợ lý AI RAG.
3. **Ứng dụng di động (`Classo-Mobile`):** 09 màn hình gốc (Native UI) viết bằng Flutter/Dart, hỗ trợ cả 04 vai trò (tối ưu trải nghiệm cho Phụ huynh và Học sinh), tích hợp lưu đệm ngoại tuyến và cấu hình thông báo đẩy.
4. **Hạ tầng triển khai (`Classo-Infra`):** Bộ cấu hình Docker Compose cho môi trường phát triển (PostgreSQL 16 tích hợp `pgvector`, Redis 7, Adminer) và môi trường sản xuất (5 container kèm Nginx Reverse Proxy).

Các phân hệ mở rộng mang tính thương mại ngoài phạm vi cốt lõi như cổng thanh toán học phí trực tuyến (VNPay/MoMo), định vị GPS xe buýt đưa đón, nhận diện khuôn mặt qua camera cổng trường và đồng bộ hai chiều với cơ sở dữ liệu ngành (EMIS/SMAS) được đưa vào danh mục phát triển tương lai tại Chương 4.

## 1.5 Giới thiệu ngôn ngữ, framework, thư viện và nền tảng sử dụng

### 1.5.1 Ngôn ngữ TypeScript và Framework NestJS (Backend)

TypeScript (phiên bản 5.4 trong dự án) là ngôn ngữ mở rộng từ JavaScript có kiểm tra kiểu tĩnh (Static Typing), giúp phát hiện sớm lỗi không khớp dữ liệu và tăng khả năng bảo trì trên hệ thống lớn.

NestJS (phiên bản 10.3) là framework phát triển ứng dụng phía máy chủ trên nền tảng Node.js, áp dụng mạnh mẽ lập trình hướng đối tượng, cơ chế tiêm phụ thuộc (Dependency Injection) và kiến trúc phân tách theo module [3]. Trong Classo, `Classo-Backend` sử dụng NestJS để tổ chức 15 module độc lập, kết hợp `class-validator` và `zod` kiểm tra dữ liệu đầu vào, `argon2` băm mật khẩu an toàn, `@nestjs/jwt` cùng `passport-jwt` xử lý xác thực, `exceljs` xử lý tập tin Excel và `@nestjs/swagger` tự động sinh tài liệu OpenAPI tại đường dẫn `/api/docs`.

### 1.5.2 Framework Next.js 14, React 18 và Hệ sinh thái giao diện (Frontend Web)

`Classo-Frontend` được xây dựng trên nền tảng **Next.js 14.2.3** (kiến trúc App Router) kết hợp **React 18.3** và **TypeScript** [4]. Next.js hỗ trợ kết hợp linh hoạt giữa thành phần phía máy chủ (Server Components) và thành phần phía máy khách (Client Components), giúp tối ưu tốc độ tải trang và tổ chức định tuyến rõ ràng theo từng phân hệ (`/admin/*`, `/teacher/*`, `/parent/*`, `/student`).

Hệ sinh thái giao diện sử dụng **Tailwind CSS 3.4** theo hướng lớp tiện ích (Utility-first), bộ thành phần truy cập chuẩn **Radix UI** (`dialog`, `select`, `tabs`, `dropdown-menu`, `avatar`), bộ biểu tượng **Lucide React**, hiệu ứng chuyển động **Framer Motion**, quản lý trạng thái và bộ đệm dữ liệu máy chủ bằng **TanStack Query 5** và **Zustand**, hiển thị bảng dữ liệu chuyên sâu với **TanStack Table 8**, cùng xác thực biểu mẫu bằng **React Hook Form** kết hợp **Zod**.

### 1.5.3 Ngôn ngữ Dart và Framework Flutter (Mobile App)

`Classo-Mobile` sử dụng ngôn ngữ **Dart (`>=3.4.0`)** và framework **Flutter (`>=3.22.0`)** để biên dịch ứng dụng di động đa nền tảng Android và iOS từ một cơ sở mã nguồn duy nhất [7]. Ứng dụng sử dụng thư viện `go_router` cho định tuyến khai báo với thanh điều hướng giữ trạng thái (`StatefulShellRoute.indexedStack`), gói `http` giao tiếp trực tiếp với REST API của Backend, gói `intl` định dạng ngày giờ tiếng Việt và `shared_preferences` lưu trữ phiên đăng nhập cũng như dữ liệu ngoại tuyến.

### 1.5.4 Hệ quản trị CSDL PostgreSQL 16 (`pgvector`), Prisma ORM và Redis 7 (BullMQ)

- **PostgreSQL 16 (`pgvector/pgvector:pg16`):** Hệ quản trị cơ sở dữ liệu quan hệ mã nguồn mở mạnh mẽ, đảm bảo toàn vẹn giao dịch ACID, hỗ trợ kiểu dữ liệu bán cấu trúc `JSONB` (lưu cấu hình động của trường như học kỳ đã khóa sổ và thời khóa biểu), chỉ mục tìm kiếm toàn văn (`tsvector` + GIN) và phần mở rộng `pgvector` lưu trữ vector 768 chiều kèm chỉ mục HNSW cho bài toán AI RAG [6].
- **Prisma ORM (phiên bản 5.14):** Công cụ ánh xạ đối tượng – quan hệ cho phép định nghĩa lược đồ **32 bảng dữ liệu** khai báo tại `prisma/schema.prisma`, quản lý 06 phiên bản di trú cơ sở dữ liệu (Migration) và tự động sinh kiểu dữ liệu TypeScript an toàn truy vấn [5].
- **Redis 7 và BullMQ:** Redis (chạy ở chế độ lưu bền vững AOF) kết hợp thư viện **BullMQ (`@nestjs/bullmq`)** đảm nhiệm hàng đợi xử lý tác vụ nền bất đồng bộ [9], tránh làm nghẽn luồng HTTP chính khi nhập hàng trăm học sinh từ Excel, gửi thông báo diện rộng hoặc băm/nhúng tài liệu AI RAG.

### 1.5.5 Giao tiếp thời gian thực Socket.io và Thông báo đẩy (FCM)

Để đảm bảo cảnh báo vắng mặt, cập nhật đơn nghỉ học, bảng tin mới và tin nhắn trò chuyện đến người dùng tức thì, hệ thống sử dụng **Socket.io** (`@nestjs/platform-socket.io` ở Backend và `socket.io-client` ở Frontend) tạo kênh kết nối song công toàn phần (Full-duplex) trên không gian tên `/realtime` có xác thực JWT [8]. Đối với thiết bị di động khi ứng dụng ở chế độ nền, Backend lưu trữ mã thiết bị trong bảng `device_tokens` và tích hợp luồng gửi thông báo đẩy qua **Firebase Cloud Messaging (FCM)**.

### 1.5.6 Google Gemini API cho phân hệ Classo AI RAG

Phân hệ `RagModule` tích hợp **Google Gemini API** [12] cho hai tác vụ chuyên biệt: tạo vector biểu diễn ngữ nghĩa 768 chiều (Embedding) cho các đoạn tài liệu quy chế nhà trường (kèm cơ chế vector dự phòng cục bộ khi chưa cấu hình khóa API) và sinh câu trả lời ngôn ngữ tự nhiên bằng mô hình **Gemini 2.5 Flash** có ràng buộc trích dẫn nguồn `[1], [2]` và từ chối trả lời khi không đủ căn cứ.

### 1.5.7 Các công cụ đóng gói, kiểm thử và môi trường phát triển

- **Quản lý Monorepo:** `pnpm` workspace quản lý tập trung `Classo-Backend` và `Classo-Frontend`.
- **Kiểm thử tự động:** **Jest** (`ts-jest`) cho **14 bộ kiểm thử đơn vị và cách ly đa trường ở Backend (59 kịch bản kiểm thử)**; **Next.js Build (34/34 trang)** + **Playwright** cho 03 bộ kiểm thử đầu cuối (E2E) ở Frontend; **Flutter Test** cho 04 tệp kiểm thử (6 kịch bản) ở Mobile; và thực nghiệm suy luận GPU RTX 3050 cho `Classo-Vision`.
- **Đóng gói và triển khai:** **Docker** và **Docker Compose** (đa tầng – Multi-stage build với tài khoản không phải `root`), **Nginx 1.27** đóng vai trò máy chủ ủy quyền ngược (Reverse Proxy) điều phối cả lưu lượng REST API và WebSocket Upgrade, **Adminer** hỗ trợ quản trị cơ sở dữ liệu trong môi trường phát triển, và **Git/GitHub** quản lý phiên bản mã nguồn.
