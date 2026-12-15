/**
 * Bộ 4 văn bản quy chế, nội quy, hướng dẫn chuẩn của Trường THPT Chu Văn An
 * dùng làm kho tri thức mẫu (Seed Corpus) cho hệ thống Classo AI RAG (~65-85 chunks sau khi cắt).
 */
export interface SeedPolicyDoc {
  title: string;
  fileName: string;
  content: string;
}

export const DEFAULT_SCHOOL_POLICY_DOCS: SeedPolicyDoc[] = [
  {
    title: 'Nội quy Học sinh & Quy chế Rèn luyện Hạnh kiểm THPT Chu Văn An (2026–2027)',
    fileName: 'noi-quy-hoc-sinh-2026-2027.md',
    content: `# CHƯƠNG I: QUY ĐỊNH CHUNG VỀ GIỜ GIẤC VÀ CHUYÊN CẦN

Điều 1. Giờ vào học và điểm danh
- Buổi sáng: Học sinh có mặt tại trường trước 07:05 để ổn định nề nếp, trống vào tiết 1 lúc 07:15, kết thúc tiết 5 lúc 11:30.
- Buổi chiều (các ngày học tăng cường/CLB): Bắt đầu lúc 13:45 và kết thúc lúc 16:30.
- Giáo viên chủ nhiệm hoặc giáo viên tiết 1 thực hiện điểm danh 1-chạm trên hệ thống Classo trong 10 phút đầu giờ. Trạng thái điểm danh (Có mặt, Đi muộn, Vắng có phép, Vắng không phép) được gửi thông báo tức thì tới Phụ huynh.

Điều 2. Quy định về nghỉ học không phép và hạ bậc Hạnh kiểm (Rèn luyện)
- Học sinh nghỉ học bắt buộc phải có đơn xin phép của Phụ huynh gửi qua Cổng Phụ huynh Classo trước 07:00 sáng ngày nghỉ.
- Nghỉ không phép 1 buổi: Giáo viên chủ nhiệm nhắc nhở trực tiếp và thông báo cho gia đình qua Classo.
- Nghỉ không phép từ 3 buổi trở lên trong 1 học kỳ (không có lý do chính đáng): Học sinh bị hạ 1 bậc xếp loại Rèn luyện (Hạnh kiểm) của học kỳ đó (từ Tốt xuống Khá, hoặc từ Khá xuống Đạt).
- Nghỉ không phép từ 5 buổi trở lên trong 1 học kỳ: Mời Phụ huynh làm việc với Ban Giám Hiệu, viết bản kiểm điểm và xét xếp loại Rèn luyện mức Đạt hoặc Chưa đạt.
- Theo quy định của Bộ GD&ĐT (Thông tư 22/2021/TT-BGDĐT), học sinh nghỉ học quá 45 buổi trong một năm học (tính cả có phép và không phép) sẽ không đủ điều kiện lên lớp.

Điều 3. Quy định về đi muộn
- Học sinh đến sau 07:15 được ghi nhận trạng thái Đi muộn trên sổ điểm danh điện tử.
- Đi muộn 3 lần trong 1 tháng được quy đổi tương đương 1 buổi vắng không phép khi xét thi đua tuần của lớp và xét rèn luyện cuối kỳ.

# CHƯƠNG II: ĐỒNG PHỤC, TÁC PHONG VÀ THIẾT BỊ ĐIỆN TỬ

Điều 4. Quy định về đồng phục
- Thứ Hai và các ngày lễ chào cờ: Nữ mặc áo dài trắng truyền thống (hoặc áo sơ mi trắng thắt nơ trường), Nam mặc áo sơ mi trắng cổ đức, quần tây xanh tím than, đeo phù hiệu THPT Chu Văn An bên ngực trái.
- Thứ Ba đến Thứ Sáu: Áo sơ mi trắng có logo trường, quần tây/váy đồng phục dài quá gối, đi giày hoặc dép có quai hậu.
- Tiết Giáo dục thể chất: Mặc đồng phục thể dục của trường và đi giày thể thao.

Điều 5. Sử dụng điện thoại di động trong trường học
- Học sinh không được sử dụng điện thoại di động, tai nghe, đồng hồ thông minh để nhắn tin, chơi game hoặc quay phim trong giờ học.
- Điện thoại chỉ được phép sử dụng khi giáo viên bộ môn yêu cầu phục vụ mục đích học tập (tra cứu tài liệu, làm bài tập trắc nghiệm trên Classo) và phải để chế độ im lặng trong suốt buổi học.
- Vi phạm lần 1: Giáo viên nhắc nhở và thu giữ đến cuối buổi học. Vi phạm từ lần 2 trở lên: Thu giữ, lập biên bản và chỉ bàn giao lại khi Phụ huynh trực tiếp đến nhận.

# CHƯƠNG III: KHEN THƯỞNG VÀ KỶ LUẬT

Điều 6. Khen thưởng cuối kỳ và cuối năm
- Danh hiệu "Học sinh Xuất sắc": Rèn luyện cả năm mức Tốt, Học tập cả năm mức Tốt và có ít nhất 6 môn học đánh giá bằng điểm số đạt điểm trung bình cả năm từ 9.0 trở lên.
- Danh hiệu "Học sinh Giỏi": Rèn luyện cả năm mức Tốt và Học tập cả năm mức Tốt.
- Khen thưởng tập thể lớp dẫn đầu chuyên cần hàng tháng (tỷ lệ đi học đạt từ 97.5% trở lên, không có học sinh vắng không phép).`,
  },
  {
    title: 'Quy chế Đánh giá, Cho điểm & Xếp loại Học lực (Thông tư 22/2021/TT-BGDĐT)',
    fileName: 'quy-che-danh-gia-hoc-luc-tt22.md',
    content: `# MỤC 1: CÁC ĐẦU ĐIỂM VÀ HỆ SỐ TRỌNG SỐ

Điều 1. Cấu trúc cột điểm trên Sổ điểm điện tử Classo
- Đánh giá thường xuyên (Hệ số 1): Bao gồm điểm Kiểm tra Miệng (ORAL) và điểm Kiểm tra 15 phút (MINUTE_15). Mỗi môn học có từ 2 đến 4 đầu điểm thường xuyên trong một học kỳ tùy số tiết/tuần.
- Đánh giá giữa kỳ (Hệ số 2): Bao gồm điểm Kiểm tra 45 phút (MINUTE_45) và điểm Thi Giữa kỳ (MID_TERM).
- Đánh giá cuối kỳ (Hệ số 3): Điểm Thi Cuối kỳ (FINAL_TERM), tổ chức tập trung theo phòng thi do Ban Giám Hiệu phân công.

Điều 2. Công thức tính Điểm Trung Bình môn học kỳ (ĐTBmhk)
- Điểm trung bình môn học kỳ được hệ thống Classo tự động tính theo công thức chuẩn:
  ĐTBmhk = (Tổng điểm hệ số 1 × 1 + Điểm giữa kỳ × 2 + Điểm cuối kỳ × 3) / (Số đầu điểm hệ số 1 + 2 + 3).
- Điểm trung bình được làm tròn đến 1 chữ số thập phân (ví dụ: 8.46 làm tròn thành 8.5).
- Điểm trung bình cả năm (ĐTBmcn) = (ĐTB HK1 + 2 × ĐTB HK2) / 3.

# MỤC 2: TIÊU CHUẨN XẾP LOẠI HỌC LỰC VÀ KHÓA SỔ ĐIỂM

Điều 3. Xếp loại mức độ đạt được của học sinh
- Mức Tốt (Giỏi): Điểm trung bình các môn từ 8.0 trở lên, tất cả các môn đánh giá bằng nhận xét đạt mức Đạt, không có môn nào dưới 6.5 và có ít nhất 6 môn đạt từ 8.0 trở lên.
- Mức Khá: Điểm trung bình các môn từ 6.5 trở lên, không có môn nào dưới 5.0 và có ít nhất 6 môn đạt từ 6.5 trở lên.
- Mức Đạt (Trung bình): Điểm trung bình từ 5.0 trở lên, tối đa 1 môn dưới 5.0 nhưng không dưới 3.5.
- Mức Chưa đạt (Yếu): Các trường hợp còn lại. Học sinh mức Chưa đạt được tham gia kiểm tra, đánh giá lại trong dịp hè.

Điều 4. Quy định chỉnh sửa điểm và Khóa sổ điểm (Audit Trail)
- Giáo viên bộ môn chỉ được phép nhập và chỉnh sửa điểm cho đúng lớp và môn mình được Ban Giám Hiệu phân công.
- Khi chỉnh sửa một con điểm đã lưu trước đó trên Classo, giáo viên BẮT BUỘC phải nhập rõ lý do chỉnh sửa (ví dụ: phúc khảo bài thi, nhập nhầm cột). Hệ thống tự động lưu vết vào Nhật ký Kiểm toán (Audit Log) gồm người sửa, thời gian, giá trị cũ, giá trị mới và lý do.
- Sau khi kết thúc học kỳ 5 ngày làm việc, Ban Giám Hiệu tiến hành Khóa sổ điểm học kỳ. Khi sổ điểm đã khóa, mọi thao tác sửa điểm của giáo viên bị chặn hoàn toàn; trường hợp đặc biệt phải làm đơn giải trình để Hiệu trưởng mở khóa tạm thời.`,
  },
  {
    title: 'Hướng dẫn Quy trình Xin nghỉ học, Bán trú & An toàn Học đường',
    fileName: 'huong-dan-nghi-hoc-ban-tru.md',
    content: `# MỤC 1: QUY TRÌNH XIN PHÉP NGHỈ HỌC TRỰC TUYẾN

Điều 1. Đối tượng và thời hạn gửi đơn
- Chỉ Phụ huynh đã liên kết hồ sơ học sinh trên Classo mới có quyền gửi đơn xin nghỉ học trực tuyến (học sinh không tự gửi đơn nghỉ phép để đảm bảo an toàn trẻ em theo Nghị định 13/2023/NĐ-CP).
- Thời hạn gửi đơn: Trước 07:00 sáng của ngày học sinh nghỉ. Trường hợp ốm đột xuất, phụ huynh cần gửi đơn trước 08:30 và nhắn tin trực tiếp cho GVCN qua mục Chat 1-1 trên Classo.
- Nếu học sinh nghỉ liên tiếp từ 2 ngày trở lên vì lý do sức khỏe, phụ huynh vui lòng chụp ảnh đơn thuốc hoặc giấy xác nhận của cơ sở y tế đính kèm trực tiếp trên đơn xin nghỉ.
- Một đơn xin nghỉ tối đa không quá 30 ngày liên tiếp.

Điều 2. Quy trình phê duyệt và đồng bộ Điểm danh
- Ngay khi phụ huynh bấm Gửi đơn, Giáo viên chủ nhiệm nhận thông báo realtime trên Web và App di động.
- Khi GVCN bấm Phê duyệt, hệ thống tự động cập nhật trạng thái "Vắng có phép" (EXCUSED_ABSENCE) vào sổ điểm danh của toàn bộ các ngày nghỉ đã đăng ký, đồng thời gửi thông báo xác nhận về máy Phụ huynh.

# MỤC 2: DỊCH VỤ BÁN TRÚ, Y TẾ HỌC ĐƯỜNG VÀ LIÊN HỆ KHẨN CẤP

Điều 3. Quy định bán trú và nghỉ trưa
- Học sinh đăng ký bán trú ăn trưa tại nhà ăn lúc 11:35 và nghỉ trưa tại phòng ngủ bán trú từ 12:15 đến 13:30 dưới sự quản lý của thầy cô quản nhiệm.
- Phụ huynh muốn báo cắt cơm bán trú trong ngày phải gửi đơn xin nghỉ trước 07:30 sáng để nhà bếp kịp điều chỉnh suất ăn và hoàn trừ tiền ăn cuối tháng.

Điều 4. Phòng Y tế và Liên hệ văn phòng nhà trường
- Phòng Y tế trường đặt tại tầng 1 nhà A, trực liên tục từ 07:00 đến 17:00 các ngày thứ Hai đến thứ Sáu.
- Văn phòng Trường THPT Chu Văn An: Số 10 Thụy Khuê, Tây Hồ, Hà Nội. Email liên hệ: vanphong@chuvanan.edu.vn.`,
  },
  {
    title: 'Kế hoạch Năm học 2026–2027, Lịch thi, CLB Ngoại khóa & Sổ tay Classo',
    fileName: 'ke-hoach-nam-hoc-2026-2027.md',
    content: `# MỤC 1: MỐC THỜI GIAN NĂM HỌC 2026–2027

Điều 1. Lịch học kỳ và nghỉ lễ
- Khai giảng năm học mới: 05/09/2026.
- Học kỳ I: Từ 05/09/2026 đến 15/01/2027. Thi Giữa kỳ I vào tuần 10 (tháng 11/2026); Thi Cuối kỳ I từ 22/12/2026 đến 30/12/2026.
- Nghỉ Tết Dương lịch 2027: Thứ Sáu ngày 01/01/2027 (học sinh đi học lại bình thường vào Thứ Hai 04/01/2027).
- Họp Phụ huynh sơ kết Học kỳ I: 08:00 Chủ nhật ngày 14/12/2026 tại phòng học của từng lớp.
- Học kỳ II: Từ 18/01/2027 đến 25/05/2027. Tổng kết năm học vào cuối tháng 5/2027.

# MỤC 2: CÂU LẠC BỘ NGOẠI KHÓA VÀ HỘI THI STEM

Điều 2. Hội thi Khoa học Kỹ thuật & STEM 2026–2027
- Đối tượng tham gia: Học sinh toàn trường (Khối 10, 11, 12), đăng ký theo nhóm từ 1 đến 2 học sinh cùng 1 giáo viên hướng dẫn.
- Hạn nộp đề cương dự án STEM: Trước 17:00 ngày 20/12/2026 qua Giáo viên chủ nhiệm hoặc Văn phòng Đoàn trường.
- Các lĩnh vực dự thi: Trí tuệ nhân tạo & Robotics, Năng lượng tái tạo, Phần mềm giáo dục thông minh, Hóa sinh & Môi trường.

Điều 3. Các Câu lạc bộ học sinh hoạt động định kỳ
- CLB Tin học & Lập trình (Classo Dev Club): Sinh hoạt chiều Thứ Tư hàng tuần tại Phòng Lab Tin học 1.
- CLB Tiếng Anh (CVA English Club): Sinh hoạt chiều Thứ Năm tại Lab Ngoại ngữ 2.
- CLB Bóng rổ & Thể thao: Sinh hoạt chiều Thứ Sáu tại Sân thể chất.

# MỤC 3: QUYỀN RIÊNG TƯ & HƯỚNG DẪN DÙNG CLASSO

Điều 4. Bảo mật dữ liệu trẻ em trên Classo (Nghị định 13/2023/NĐ-CP)
- Mỗi tài khoản Phụ huynh chỉ được xem hồ sơ, điểm danh, điểm số và đơn xin nghỉ của đúng con mình.
- Học sinh chỉ được xem bảng điểm và chuyên cần của bản thân, không xem được điểm cá nhân của bạn khác.
- Tin nhắn Chat 1-1 giữa Giáo viên và Phụ huynh là kênh riêng tư, người thứ ba không thể truy cập.`,
  },
  {
    title: 'Cẩm nang Phụ huynh THPT Chu Văn An — Đồng hành, Bán trú, Học phí & Liên lạc GVCN',
    fileName: 'cam-nang-phu-huynh-2026-2027.md',
    content: `# MỤC 1: ĐỒNG HÀNH CÙNG CON TRÊN SỔ LIÊN LẠC ĐIỆN TỬ CLASSO

Điều 1. Theo dõi chuyên cần và cảnh báo vắng mặt tức thì
- Phụ huynh nhận thông báo đẩy (Push Notification) ngay khi GVCN điểm danh đầu giờ (07:15–07:25).
- Nếu con bị ghi nhận "Vắng không phép" hoặc "Đi muộn", phụ huynh nên kiểm tra mục Lịch sử điểm danh trên Cổng Phụ huynh và nhắn tin ngay trong phòng Chat 1-1 với GVCN để xác minh an toàn cho con.
- Phụ huynh có thể hỏi trực tiếp Trợ lý AI Classo các câu như: "Tháng này con nghỉ mấy buổi?", "Môn nào con đang tụt điểm?", "Hôm nay mình bỏ lỡ thông báo nào?".

Điều 2. Lịch họp Phụ huynh và tiếp phụ huynh định kỳ
- Họp Phụ huynh đầu năm: Chủ nhật tuần thứ 2 tháng 9 (triển khai kế hoạch học tập và bầu Ban đại diện CMHS).
- Họp Phụ huynh sơ kết Học kỳ I: 08:00 Chủ nhật ngày 14/12/2026 tại phòng học của từng lớp.
- Họp Phụ huynh tổng kết năm học: Chủ nhật tuần cuối tháng 5/2027.
- Giờ tiếp phụ huynh trực tiếp của GVCN: Chiều Thứ Sáu hàng tuần từ 15:30 đến 17:00 tại phòng Hội đồng (đặt lịch trước qua Chat 1-1 Classo).

# MỤC 2: QUY ĐỊNH HỌC PHÍ, BÁN TRÚ VÀ BẢO HIỂM Y TẾ

Điều 3. Mức thu và thời hạn đóng các khoản đầu năm (tham khảo năm học 2026–2027)
- Học phí công lập theo quy định của HĐND Thành phố: Thu theo kỳ (HK1 nộp trước 15/10/2026, HK2 nộp trước 15/03/2027).
- Tiền ăn bán trú: 38.000 VNĐ/suất trưa (thu theo số ngày thực ăn; nếu phụ huynh báo cắt cơm qua đơn xin nghỉ trước 07:30 sáng sẽ được khấu trừ vào cuối tháng).
- Bảo hiểm y tế học sinh bắt buộc: Đóng 1 lần vào đầu năm học theo mức hỗ trợ 30% của Nhà nước.
- Kênh nộp: Chuyển khoản vào tài khoản Kho bạc/Ngân hàng của Trường THPT Chu Văn An (ghi rõ cú pháp: MaHS_HoTen_Lop_NoiDung).

Điều 4. Hỗ trợ tâm lý học đường và tư vấn hướng nghiệp cho phụ huynh
- Phòng Tham vấn Tâm lý Học đường (Tầng 2 nhà B) mở cửa từ Thứ Hai đến Thứ Sáu (08:00–16:30), hỗ trợ miễn phí cho học sinh và phụ huynh khi con gặp áp lực thi cử, thay đổi tâm lý tuổi vị thành niên hoặc chọn tổ hợp môn/ngành đại học.`,
  },
  {
    title: 'Sổ tay Học sinh THPT Chu Văn An — Quy chế Phòng thi, Ôn tập & Rèn luyện',
    fileName: 'so-tay-hoc-sinh-2026-2027.md',
    content: `# MỤC 1: QUY CHẾ PHÒNG THI GIỮA KỲ VÀ CUỐI KỲ

Điều 1. Quy định trước và trong giờ thi
- Học sinh có mặt tại phòng thi trước giờ phát đề ít nhất 15 phút, mang theo Thẻ học sinh, bút mực xanh/đen, bút chì 2B, tẩy, thước kẻ và máy tính cầm tay không có chức năng soạn thảo văn bản (Casio fx-570VN, fx-580VN X, fx-880BTG).
- Tuyệt đối không mang điện thoại di động, đồng hồ thông minh, tài liệu hoặc giấy nháp cá nhân vào phòng thi.
- Nếu đến muộn quá 15 phút sau khi tính giờ làm bài, học sinh không được vào phòng thi và phải làm đơn xin thi bổ sung có xác nhận của Phụ huynh và Ban Giám Hiệu.

Điều 2. Xử lý vi phạm quy chế thi và phúc khảo bài thi
- Nhìn bài hoặc trao đổi trong phòng thi: Lần 1 bị Khiển trách (trừ 25% điểm bài thi), lần 2 bị Cảnh cáo (trừ 50% điểm bài thi). Mang tài liệu/điện thoại: Đình chỉ thi (điểm 0).
- Thời hạn nộp đơn phúc khảo: Trong vòng 3 ngày làm việc kể từ khi giáo viên công bố điểm trên Sổ điểm Classo. Kết quả phúc khảo (nếu thay đổi điểm) được giáo viên cập nhật kèm lý do trong Audit Log.

# MỤC 2: PHƯƠNG PHÁP ÔN TẬP, BÀI TẬP VỀ NHÀ & THƯ VIỆN

Điều 3. Quản lý bài tập về nhà và lịch học trên Classo
- Học sinh kiểm tra mục Bài tập về nhà trên Cổng Học sinh (/student) hoặc App Classo Mobile mỗi tối và tích hoàn thành sau khi làm xong.
- Khung giờ tự học khuyến nghị: Ôn lại kiến thức bài cũ 30 phút, làm bài tập hệ số 1–2 trước, chuẩn bị đề cương ôn thi cuối kỳ tối thiểu 2 tuần trước lịch thi (22/12/2026).

Điều 4. Thư viện trường và Phòng tự học
- Thư viện THPT Chu Văn An (Tầng 2 nhà A) mở cửa từ 07:30 đến 17:00 (Thứ Hai – Thứ Sáu). Học sinh được mượn tối đa 3 đầu sách tham khảo trong 14 ngày bằng Thẻ học sinh và sử dụng khu vực tự học có Wi-Fi nội bộ.`,
  },
  {
    title: 'Quy chế Học bổng Khuyến học, Thi đua Lớp & Thủ tục Chuyển lớp / Bảo lưu',
    fileName: 'hoc-bong-thi-dua-chuyen-lop.md',
    content: `# MỤC 1: HỌC BỔNG KHUYẾN HỌC VÀ KHEN THƯỞNG HỌC SINH

Điều 1. Học bổng Khuyến học Chu Văn An
- Học bổng Xuất sắc toàn diện (3.000.000 VNĐ/học kỳ): Dành cho top 3 học sinh có điểm trung bình học kỳ cao nhất mỗi khối (tối thiểu từ 9.0 trở lên, không có môn nào dưới 8.0, rèn luyện mức Tốt).
- Học bổng Vượt khó hiếu học (1.500.000 VNĐ/học kỳ): Dành cho học sinh có hoàn cảnh khó khăn nhưng đạt học lực từ Khá trở lên và rèn luyện mức Tốt.
- Khen thưởng giải Học sinh Giỏi cấp Thành phố / Quốc gia và Hội thi STEM: Thưởng theo quy chế chi tiêu nội bộ và cộng điểm thi đua cho tập thể lớp.

# MỤC 2: THỦ TỤC CHUYỂN LỚP, ĐỔI TỔ HỢP MÔN VÀ CẤP LẠI THẺ

Điều 2. Quy định đổi tổ hợp môn lựa chọn và chuyển lớp
- Học sinh chỉ được xem xét đổi môn học lựa chọn (theo chương trình GDPT 2018) vào cuối năm học (lớp 10 lên 11 hoặc lớp 11 lên 12) sau khi có đơn của Phụ huynh, sự đồng ý của Hiệu trưởng và bài kiểm tra bổ sung kiến thức môn mới đạt từ 5.0 trở lên.
- Thủ tục cấp lại Thẻ học sinh bị mất: Học sinh đăng ký tại Văn phòng Đoàn trường (phí in lại 20.000 VNĐ, nhận thẻ sau 3 ngày làm việc).`,
  },
];
