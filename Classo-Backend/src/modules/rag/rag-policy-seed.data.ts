/**
 * Bộ 7 văn bản quy chế, nội quy, bán trú & cẩm nang chuẩn của Trường Tiểu học Kim Đồng (Cấp 1 · Khối 1–5)
 * dùng làm kho tri thức mẫu (Seed Corpus) cho hệ thống Classo AI RAG (~45–60 chunks sau khi cắt).
 */
export interface SeedPolicyDoc {
  title: string;
  fileName: string;
  content: string;
}

export const DEFAULT_SCHOOL_POLICY_DOCS: SeedPolicyDoc[] = [
  {
    title: 'Nội quy Học sinh Tiểu học Kim Đồng & Quy định Đưa đón An toàn (2026–2027)',
    fileName: 'noi-quy-tieu-hoc-kim-dong-2026-2027.md',
    content: `# CHƯƠNG I: GIỜ GIẤC HỌC TẬP 2 BUỔI/NGÀY VÀ ĐIỂM DANH

Điều 1. Khung giờ học chính khóa (Mỗi tiết 35 phút)
- Buổi sáng: Phụ huynh đưa học sinh đến cổng trường từ 07:15 đến 07:30. Học sinh tập trung truy bài đầu giờ lúc 07:35, vào Tiết 1 lúc 07:45 và kết thúc Tiết 4 lúc 10:55.
- Nghỉ trưa và ăn bán trú: Học sinh ăn trưa tại lớp/nhà ăn từ 11:00 đến 11:45, ngủ trưa từ 11:50 đến 13:45 dưới sự trông nom của cô giáo quản nhiệm bán trú.
- Buổi chiều: Vào Tiết 5 lúc 14:00, kết thúc Tiết 7 lúc 16:15 (Khối 1 và Khối 2 tan học sớm hơn lúc 16:05 để tránh ùn tắc cổng trường).
- Giáo viên chủ nhiệm thực hiện điểm danh 1-chạm trên Classo trước 08:00 sáng. Trạng thái Có mặt, Đi muộn, Vắng có phép hoặc Vắng không phép được gửi thông báo tức thì tới điện thoại Phụ huynh.

Điều 2. Quy định đưa đón học sinh an toàn tại cổng trường
- Nhà trường phân làn đón con rõ ràng: Cổng Chính (Số 15 Phố Kim Đồng) dành cho Khối 1, Khối 2 và Khối 3; Cổng Phụ (Ngõ 18 Kim Đồng) dành cho Khối 4 và Khối 5.
- Phụ huynh đi xe máy/ô tô bắt buộc xếp xe gọn gàng ngoài vạch vàng, không đỗ xe trước lòng cổng gây cản trở giao thông.
- Để đảm bảo an toàn tuyệt đối cho trẻ em, Giáo viên chủ nhiệm chỉ bàn giao học sinh cho Bố, Mẹ hoặc người thân đã đăng ký sẵn danh sách ủy quyền đón con trên ứng dụng Classo.
- Trường hợp đột xuất nhờ người khác đón hộ, Phụ huynh bắt buộc nhắn tin xác nhận kèm họ tên và số điện thoại người đón cho Giáo viên chủ nhiệm qua Chat Classo trước 15:30.

# CHƯƠNG II: ĐỒNG PHỤC, NỀ NẾP VÀ ĐỒ DÙNG HỌC TẬP

Điều 3. Quy định đồng phục học sinh Tiểu học Kim Đồng
- Thứ Hai chào cờ và ngày lễ: Học sinh mặc áo sơ mi trắng ngắn tay có logo Trường Tiểu học Kim Đồng, quần xanh tím than (nam) hoặc chân váy xếp ly xanh tím than (nữ), thắt khăn quàng đỏ đối với Đội viên (Khối 4, Khối 5) và đeo thẻ học sinh.
- Thứ Ba đến Thứ Sáu: Áo polo đồng phục xanh trắng của trường, đi giày thể thao hoặc dép có quai hậu (tuyệt đối không đi dép lê tránh trơn trượt cầu thang).
- Ngày có tiết Giáo dục Thể chất: Mặc bộ đồng phục thể dục của trường và mang theo bình nước cá nhân có ghi rõ họ tên, lớp.

Điều 4. Sử dụng đồng hồ thông minh và đồ dùng cá nhân
- Học sinh Tiểu học không mang điện thoại di động, đồ chơi nguy hiểm, vật sắc nhọn hoặc tiền mặt mệnh giá lớn đến trường.
- Học sinh được phép đeo đồng hồ định vị trẻ em để phụ huynh tiện liên hệ lúc tan học, nhưng bắt buộc bật chế độ "Trong lớp học" (Im lặng/Khóa màn hình) từ 07:45 đến 16:15.
- Phụ huynh vui lòng ghi tên và lớp của con lên áo khoác, mũ, bình nước và hộp bút để tránh thất lạc.

# CHƯƠNG III: KHEN THƯỞNG VÀ RÈN LUYỆN TÍCH CỰC

Điều 5. Nguyên tắc giáo dục kỷ luật tích cực tại cấp Tiểu học
- Trường Tiểu học Kim Đồng không áp dụng hình thức hạ hạnh kiểm hay kỷ luật tiêu cực đối với học sinh cấp 1; giáo viên luôn phối hợp với gia đình để động viên, uốn nắn thói quen tốt.
- Cuối mỗi tuần, Giáo viên chủ nhiệm trao Phiếu Bé Ngoan và điểm Sao Tích Cực cho học sinh đi học đúng giờ, lễ phép, biết giúp đỡ bạn bè và giữ gìn vệ sinh lớp học.`,
  },
  {
    title: 'Quy chế Đánh giá Học sinh Tiểu học (Thông tư 27/2020/TT-BGDĐT)',
    fileName: 'quy-che-danh-gia-thong-tu-27.md',
    content: `# MỤC 1: NGUYÊN TẮC ĐÁNH GIÁ HỌC SINH TIỂU HỌC THEO THÔNG TƯ 27

Điều 1. Kết hợp đánh giá bằng nhận xét và điểm số nguyên
- Thực hiện Thông tư 27/2020/TT-BGDĐT của Bộ GD&ĐT, học sinh Trường Tiểu học Kim Đồng được đánh giá thường xuyên bằng lời nhận xét động viên, chỉ rõ ưu điểm và nội dung cần rèn thêm.
- Các môn học đánh giá kết hợp bằng nhận xét và điểm số kiểm tra định kỳ (điểm nguyên từ 0 đến 10, không cho điểm thập phân):
  + Lớp 1, Lớp 2, Lớp 3: Toán và Tiếng Việt (kiểm tra cuối học kỳ I và cuối năm học). Riêng Lớp 3 có thêm môn Tiếng Anh và Tin học & Công nghệ kiểm tra cuối kỳ.
  + Lớp 4, Lớp 5: Toán, Tiếng Việt (kiểm tra giữa kỳ và cuối kỳ); Tiếng Anh, Khoa học, Lịch sử & Địa lí, Tin học & Công nghệ (kiểm tra cuối kỳ I và cuối năm).
- Các môn học đánh giá hoàn toàn bằng nhận xét (mức Hoàn thành tốt - T, Hoàn thành - H, Chưa hoàn thành - C): Đạo đức, Tự nhiên & Xã hội (lớp 1–3), Giáo dục Thể chất, Nghệ thuật (Âm nhạc, Mỹ thuật), Hoạt động Trải nghiệm.

Điều 2. Đánh giá 5 Phẩm chất chủ yếu và 3 Năng lực cốt lõi
- 5 Phẩm chất chủ yếu: Yêu nước, Nhân ái, Chăm chỉ, Trung thực, Trách nhiệm.
- 3 Năng lực cốt lõi chung: Tự chủ và tự học, Giao tiếp và hợp tác, Giải quyết vấn đề và sáng tạo.
- Kết quả rèn luyện phẩm chất và năng lực được xếp theo 3 mức: Tốt (T), Đạt (Đ), Cần cố gắng (C).

# MỤC 2: TIÊU CHUẨN XÉT KHEN THƯỞNG CUỐI NĂM HỌC

Điều 3. Danh hiệu "Học sinh Xuất sắc" (Hoàn thành xuất sắc các nội dung học tập và rèn luyện)
- Kết quả đánh giá tất cả các môn học và hoạt động giáo dục đạt mức Hoàn thành tốt (T).
- Các phẩm chất và năng lực đều đạt mức Tốt (T).
- Bài kiểm tra định kỳ cuối năm học của tất cả các môn có điểm số đều đạt từ 9 điểm trở lên (9 hoặc 10 điểm).

Điều 4. Danh hiệu "Học sinh Tiêu biểu hoàn thành tốt trong học tập và rèn luyện"
- Dành cho học sinh chưa đạt mức Xuất sắc nhưng có thành tích nổi bật ít nhất một môn học hoặc có tiến bộ rõ rệt ít nhất một phẩm chất, năng lực và được tập thể lớp công nhận.
- Học sinh đạt giải trong các kỳ thi cấp Quận, Thành phố (Viết chữ đẹp, Trạng Nguyên Tiếng Việt, Tin học trẻ, Thể dục thể thao) được Hiệu trưởng tặng Giấy khen riêng.

# MỤC 3: QUY ĐỊNH CHỈNH SỬA ĐIỂM VÀ BẢO MẬT HỌC BẠ ĐIỆN TỬ

Điều 5. Nhật ký Kiểm toán (Audit Trail) và Khóa sổ điểm
- Giáo viên chủ nhiệm và giáo viên bộ môn chỉ được nhập điểm và nhận xét cho đúng lớp, đúng môn được Ban Giám Hiệu phân công trên Classo.
- Mọi thao tác chỉnh sửa điểm kiểm tra định kỳ đã lưu đều bắt buộc ghi rõ lý do và được lưu vết vĩnh viễn trong Audit Log. Phụ huynh chỉ xem được kết quả của con em mình, tuyệt đối không công khai xếp hạng thứ bậc học sinh giữa lớp.`,
  },
  {
    title: 'Quy định Bán trú, Thực đơn Dinh dưỡng Tuần & Dị ứng Thực phẩm',
    fileName: 'quy-dinh-ban-tru-thuc-don-dinh-duong.md',
    content: `# MỤC 1: DỊCH VỤ BÁN TRÚ VÀ QUY TRÌNH BÁO CẮT CƠM

Điều 1. Chi phí và suất ăn bán trú năm học 2026–2027
- Tiền ăn bán trú của học sinh Trường Tiểu học Kim Đồng là 35.000 đồng/ngày (bao gồm 1 bữa trưa chính 3 món mặn-xào-canh + tráng miệng hoa quả tươi và 1 bữa xế chiều lúc 14:35 gồm sữa tươi/sữa chua/bánh ngọt).
- Phí chăm sóc bán trú (quản nhiệm buổi trưa): 150.000 đồng/tháng. Tiền ăn được quyết toán công khai theo số ngày ăn thực tế của từng học sinh vào cuối tháng.

Điều 2. Quy định báo cắt cơm bán trú trong ngày
- Khi học sinh nghỉ học hoặc không ăn bán trú trong ngày, Phụ huynh BẮT BUỘC gửi Đơn xin nghỉ học trên ứng dụng Classo (hoặc báo cho GVCN) trước 08:00 sáng.
- Hệ thống sẽ tự động tổng hợp danh sách cắt cơm gửi Nhà bếp lúc 08:15 và hoàn trừ đủ 35.000 đồng/ngày vào bảng quyết toán cuối tháng.
- Các trường hợp báo sau 08:00 sáng khi Nhà bếp đã sơ chế thực phẩm sẽ không thể hoàn tiền ăn của ngày hôm đó.

# MỤC 2: THỰC ĐƠN DINH DƯỠNG MẪU TRONG TUẦN

Điều 3. Thực đơn tuần chuẩn đảm bảo an toàn thực phẩm
- Thứ Hai: Thịt gà kho gừng, đậu phụ sốt cà chua, canh rau cải nấu thịt băm, tráng miệng chuối tiêu; Bữa xế: Sữa tươi tiệt trùng TH True Milk.
- Thứ Ba: Cá thu sốt cà chua (đã lọc xương kỹ), trứng rán ngải cứu, canh bí đỏ hầm xương, tráng miệng dưa hấu; Bữa xế: Sữa chua nha đam.
- Thứ Tư: Bò hầm khoai tây cà rốt, su su xào tỏi, canh mồng tơi nấu tôm khô, tráng miệng cam sành; Bữa xế: Bánh bông lan trứng muối + sữa đậu nành.
- Thứ Năm: Tôm rim thịt ba chỉ, bắp cải luộc chấm trứng, canh chua cá lóc (lọc xương), tráng miệng táo đỏ; Bữa xế: Cháo thịt bằm cà rốt.
- Thứ Sáu: Sườn xào chua ngọt, đậu cô ve xào thịt, canh rau ngót nấu thịt, tráng miệng ổi ngọt; Bữa xế: Sữa tươi có đường + bánh quy bơ.

# MỤC 3: QUẢN LÝ DỊ ỨNG THỰC PHẨM VÀ GIẤC NGỦ TRƯA

Điều 4. Khai báo dị ứng thực phẩm cho học sinh
- Phụ huynh có con bị dị ứng hải sản (tôm, cua, cá), dị ứng sữa bò, đậu phộng hoặc các thực phẩm đặc thù cần ghi rõ trong Hồ sơ Y tế học sinh và nhắn trực tiếp cho Giáo viên chủ nhiệm.
- Nhà bếp chuẩn bị khay cơm riêng có dán tên học sinh dị ứng (thay tôm/cá bằng thịt nạc thăn hoặc trứng) và lưu mẫu thức ăn 24 giờ theo đúng quy định của Bộ Y tế.
- Học sinh ngủ trưa tại lớp có điều hòa 2 chiều (mùa hè 26–27°C, mùa đông giữ ấm), mỗi học sinh sử dụng chăn gối cá nhân được gửi về nhà giặt vào chiều Thứ Sáu hàng tuần.`,
  },
  {
    title: 'Hướng dẫn Xin nghỉ học, Dặn uống thuốc & Y tế Học đường Cấp 1',
    fileName: 'huong-dan-nghi-hoc-y-te-hoc-duong.md',
    content: `# MỤC 1: QUY TRÌNH XIN PHÉP NGHỈ HỌC TRỰC TUYẾN TRÊN CLASSO

Điều 1. Đối tượng gửi đơn và thời hạn duyệt
- Theo quy định bảo vệ trẻ em (Nghị định 13/2023/NĐ-CP), chỉ Phụ huynh đã liên kết tài khoản với con trên Classo mới có quyền tạo Đơn xin nghỉ học trực tuyến.
- Thời hạn gửi đơn: Trước 07:30 sáng ngày nghỉ (hoặc trước 08:00 sáng để tự động cắt cơm bán trú).
- Khi Giáo viên chủ nhiệm bấm Phê duyệt đơn, trạng thái điểm danh của con tự động chuyển sang "Vắng có phép" (EXCUSED_ABSENCE) và Phụ huynh nhận thông báo xác nhận ngay lập tức.
- Trường hợp con bị bệnh truyền nhiễm (sốt xuất huyết, cúm A, thủy đậu, tay chân miệng, đau mắt đỏ), Phụ huynh vui lòng cho con nghỉ ở nhà điều trị dứt điểm, đính kèm giấy khám bác sĩ để nhà trường chủ động khử khuẩn lớp học.

# MỤC 2: QUY ĐỊNH DẶN UỐNG THUỐC TẠI TRƯỜNG

Điều 2. Nguyên tắc gửi thuốc cho cô giáo
- Nhà trường chỉ nhận hỗ trợ cho học sinh uống thuốc theo đơn bác sĩ khi Phụ huynh gửi kèm lời dặn rõ ràng qua Chat Classo hoặc ghi giấy dán ngoài túi thuốc: Họ tên học sinh, lớp, tên thuốc, liều lượng từng cữ, uống trước hay sau bữa ăn trưa.
- Tuyệt đối không tự ý gửi thuốc kháng sinh không rõ nguồn gốc hoặc không chia sẵn liều lượng.
- Cô giáo quản nhiệm và Cán bộ Y tế sẽ đối chiếu đúng tên học sinh trước khi cho uống và xác nhận lại với Phụ huynh sau bữa trưa.

# MỤC 3: PHÒNG Y TẾ HỌC ĐƯỜNG VÀ KHÁM SỨC KHỎE ĐỊNH KỲ

Điều 3. Trực Y tế và xử trí sơ cứu ban đầu
- Phòng Y tế Trường Tiểu học Kim Đồng đặt tại Tầng 1 Nhà A, có điều dưỡng trực liên tục từ 07:15 đến 16:45 từ Thứ Hai đến Thứ Sáu.
- Nếu học sinh có biểu hiện sốt từ 38°C trở lên, đau bụng, nôn hoặc chấn thương nhẹ trong giờ học, cán bộ y tế sẽ sơ cứu tại chỗ và gọi điện ngay cho Phụ huynh để phối hợp đón con đi khám.
- Hàng năm, nhà trường phối hợp với Trung tâm Y tế Quận Hoàng Mai tổ chức Khám sức khỏe tổng quát, khám mắt (phòng chống cận thị học đường) và khám nha khoa miễn phí cho 100% học sinh vào đầu tháng 12.

Điều 4. Thông tin liên hệ Văn phòng Trường Tiểu học Kim Đồng
- Địa chỉ: Số 15 Phố Kim Đồng, Phường Giáp Bát, Quận Hoàng Mai, Hà Nội.
- Email Văn phòng: c1kimdong@hanoiedu.vn · Hotline Trực ban & Y tế: 024.3864.1515.`,
  },
  {
    title: 'Kế hoạch Năm học 2026–2027, Lịch Kiểm tra Định kỳ & Sự kiện Tiểu học',
    fileName: 'ke-hoach-nam-hoc-tieu-hoc-2026-2027.md',
    content: `# MỤC 1: MỐC THỜI GIAN NĂM HỌC 2026–2027

Điều 1. Lịch tựu trường, học kỳ và nghỉ lễ
- Tựu trường Khối 1 (Tuần lễ làm quen): Thứ Hai ngày 24/08/2026. Khai giảng toàn trường: 05/09/2026.
- Học kỳ I: Từ 05/09/2026 đến 15/01/2027 (18 tuần thực học).
- Học kỳ II: Từ 18/01/2027 đến 25/05/2027 (17 tuần thực học). Bế giảng và Lễ ra trường học sinh Khối 5 vào ngày 28/05/2027.
- Nghỉ Tết Dương lịch 2027: Thứ Sáu ngày 01/01/2027; học sinh đi học lại bình thường vào Thứ Hai 04/01/2027.

# MỤC 2: LỊCH KIỂM TRA ĐỊNH KỲ (KTĐK) HỌC KỲ I

Điều 2. Lịch kiểm tra tập trung toàn trường
- Kiểm tra Giữa Học kỳ I (dành cho Khối 4 và Khối 5): Tuần 10 (tháng 11/2026), gồm 2 môn Toán và Tiếng Việt.
- Kiểm tra Cuối Học kỳ I (Khối 1 đến Khối 5):
  + Thứ Hai ngày 21/12/2026 (08:00 – 08:40): Môn Toán (thời lượng 40 phút, làm bài ngay tại phòng học của lớp).
  + Thứ Ba ngày 22/12/2026 (08:00 – 09:00): Môn Tiếng Việt (phần Đọc hiểu & Viết chính tả/Tập làm văn).
  + Thứ Tư ngày 23/12/2026 (08:00 – 08:35): Môn Tiếng Anh (Khối 3, 4, 5) và Khoa học / Lịch sử & Địa lí (Khối 4, 5).
- Quy định phòng kiểm tra: Học sinh mang đầy đủ bút mực tím (Khối 2–5) hoặc bút chì 2B (Khối 1), thước kẻ, tẩy; không sử dụng bút xóa nước.

# MỤC 3: CÁC SỰ KIỆN VÀ HỘI THI NỔI BẬT

Điều 3. Hội thi, Ngày hội Đọc sách và Tham quan Trải nghiệm
- Hội thi "Viết chữ đẹp – Giữ vở sạch" cấp trường: Tổ chức vào sáng Thứ Bảy ngày 28/11/2026 cho học sinh tiêu biểu từ Khối 1 đến Khối 5.
- Ngày hội Đọc sách "Trang sách tuổi thơ": Tổ chức vào tháng 03/2027 tại Sân trường Kim Đồng, khuyến khích mỗi học sinh quyên góp 1 cuốn truyện thiếu nhi cho Thư viện Xanh.
- Chương trình Tham quan Học tập Trải nghiệm (Trang trại Giáo dục Erahouse / Bảo tàng Dân tộc học): Dự kiến tổ chức 1 lần/học kỳ với sự đồng hành của Ban đại diện Cha mẹ học sinh từng lớp.`,
  },
  {
    title: 'Cẩm nang Phụ huynh Tiểu học Kim Đồng (Đồng hành cùng con trên Classo)',
    fileName: 'cam-nang-phu-huynh-tieu-hoc-kim-dong.md',
    content: `# MỤC 1: ĐỒNG HÀNH CÙNG CON TỪ LỚP 1 ĐẾN LỚP 5

Điều 1. Lưu ý dành riêng cho Phụ huynh Khối 1
- Trong 2 tháng đầu năm học, Phụ huynh không tạo áp lực điểm số hay so sánh con với bạn bè; tập trung rèn tư thế ngồi viết thẳng lưng, cách cầm bút đúng và thói quen tự sắp xếp sách vở theo Thời khóa biểu mỗi tối.
- Giáo viên chủ nhiệm Khối 1 cập nhật nhận xét tiến độ tập đọc, tập viết hàng tuần trên Sổ liên lạc điện tử Classo để gia đình phối hợp luyện đọc 15 phút mỗi tối cùng con.

Điều 2. Theo dõi nhiều con cùng học tại trường trên một tài khoản Classo
- Phụ huynh có từ 2 con trở lên đang theo học tại Trường Tiểu học Kim Đồng (ví dụ một bé học Khối 5 và một bé học Khối 2) chỉ cần đăng nhập bằng 1 số điện thoại duy nhất trên Web hoặc App Classo.
- Tại Cổng Phụ huynh, bố mẹ có thể chuyển đổi nhanh giữa hồ sơ từng con để xem điểm danh sáng nay, thực đơn bán trú, bài tập cuối tuần, điểm kiểm tra định kỳ và nhận xét của từng cô giáo chủ nhiệm.

# MỤC 2: PHỐI HỢP VỚI GIÁO VIÊN VÀ HỌP PHỤ HUYNH

Điều 3. Lịch Họp Cha mẹ Học sinh định kỳ
- Năm học có 3 kỳ họp Cha mẹ Học sinh: Đầu năm (tháng 9), Sơ kết Học kỳ I (08:00 Chủ nhật ngày 13/12/2026 tại phòng học của từng lớp) và Tổng kết năm học (tháng 5/2027).
- Trong buổi họp, Giáo viên chủ nhiệm chỉ trao đổi riêng kết quả học tập của từng em, không đọc tên phê bình học sinh trước tập thể phụ huynh.

Điều 4. Nguyên tắc giao tiếp với Giáo viên qua Classo Chat
- Phụ huynh nhắn tin trao đổi riêng với Giáo viên chủ nhiệm hoặc Giáo viên bộ môn trong khung giờ từ 07:00 đến 21:00 hàng ngày (trừ trường hợp khẩn cấp về sức khỏe hoặc đón con).
- Trong giờ lên lớp, giáo viên không sử dụng điện thoại nên sẽ phản hồi tin nhắn của Phụ huynh vào giờ ra chơi, giờ nghỉ trưa hoặc sau 16:30.`,
  },
  {
    title: 'Sổ tay Bé ngoan Tiểu học Kim Đồng (An toàn, Thư viện & Câu lạc bộ)',
    fileName: 'so-tay-be-ngoan-tieu-hoc-kim-dong.md',
    content: `# MỤC 1: 5 THÓI QUEN BÉ NGOAN KIM ĐỒNG

Điều 1. An toàn tại trường học và ngoài cổng trường
- Khi đến trường: Các con nhớ chào ông bà, bố mẹ, chào bác bảo vệ và thầy cô giáo; đi bộ sát lề phải trên hành lang và cầu thang, không chạy nhảy xô đẩy nhau.
- Khi tan học: Nếu bố mẹ chưa kịp đến đón, các con đứng chờ ngay trong sân trường cạnh phòng Bảo vệ hoặc đi cùng cô giáo chủ nhiệm, tuyệt đối không đi theo người lạ hoặc tự ý ra ngoài lòng đường.
- Giờ ra chơi: Chơi các trò chơi lành mạnh như đá cầu, nhảy dây, ô ăn quan, đọc sách tại Thư viện Xanh; bỏ rác đúng nơi quy định và rửa tay bằng xà phòng trước khi ăn cơm bán trú.

# MỤC 2: THƯ VIỆN XANH VÀ BÀI TẬP VỀ NHÀ

Điều 2. Nội quy mượn sách Thư viện Xanh
- Thư viện Xanh Trường Tiểu học Kim Đồng mở cửa từ 08:00 đến 16:00 các ngày trong tuần với hơn 5.000 đầu sách thiếu nhi, truyện tranh khoa học, truyện song ngữ Anh–Việt.
- Mỗi học sinh được mượn tối đa 2 cuốn truyện trong thời hạn 7 ngày, giữ gìn sách phẳng phiu, không viết vẽ lên trang sách.

Điều 3. Xem bài tập và Thời khóa biểu trên Classo
- Theo quy định của Bộ GD&ĐT đối với trường học 2 buổi/ngày, học sinh hoàn thành hầu hết bài luyện tập ngay tại lớp; cuối tuần giáo viên chỉ giao Phiếu ôn tập nhẹ nhàng (15–20 phút) hoặc bài tập thực hành đọc sách, vẽ tranh trên mục Bài tập của Classo.

# MỤC 3: 4 CÂU LẠC BỘ NĂNG KHIẾU SAU GIỜ HỌC

Điều 4. Đăng ký Câu lạc bộ ngoại khóa (16:20 – 17:15)
- CLB Cờ Vua Trí Tuệ: Sinh hoạt Thứ Ba và Thứ Năm tại Phòng Đa năng (dành cho Khối 1–5).
- CLB Bóng đá & Bóng rổ Mini: Sinh hoạt Thứ Hai và Thứ Tư tại Sân thể chất (dành cho Khối 2–5).
- CLB Mỹ thuật Sáng tạo & Luyện chữ đẹp: Sinh hoạt Thứ Tư và Thứ Sáu tại Phòng Mỹ thuật (dành cho Khối 1–5).
- CLB Tiếng Anh Giao tiếp & Hát Tiếng Anh (English Kids Club): Sinh hoạt Thứ Ba và Thứ Sáu tại Phòng Ngoại ngữ (dành cho Khối 1–5).`,
  },
];
