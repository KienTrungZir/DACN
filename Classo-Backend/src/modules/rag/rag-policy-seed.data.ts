/**
 * Kho tri thức chuẩn 18 tài liệu phân tầng theo đúng Vai trò / Khối / Lớp của Trường Tiểu học Kim Đồng
 * (Cấp 1 · Khối 1–5 · Thông tư 27/2020/TT-BGDĐT · Nghị định 13/2023/NĐ-CP).
 *
 * Phân tầng quyền truy cập (Pre-Filter trong SQL trước khi tìm vector):
 * - ALL_SCHOOL  (4 tài liệu): Mọi thành viên trong trường đều được tra cứu.
 * - ROLE_ADMIN  (3 tài liệu): CHỈ Ban Giám Hiệu / Hiệu trưởng.
 * - ROLE_TEACHER(3 tài liệu): CHỈ Giáo viên (GVCN & GV Chuyên biệt) và BGH.
 * - ROLE_PARENT (2 tài liệu): CHỈ Phụ huynh và BGH.
 * - ROLE_STUDENT(2 tài liệu): CHỈ Học sinh và BGH.
 * - GRADE       (2 tài liệu): CHỈ Phụ huynh/Học sinh/Giáo viên thuộc đúng Khối (Khối 1, Khối 5) và BGH.
 * - CLASS       (2 tài liệu): CHỈ Phụ huynh/Học sinh/Giáo viên thuộc đúng Lớp (5A1, 2A1) và BGH.
 */
export type SeedPolicyAudience =
  | 'ALL_SCHOOL'
  | 'ROLE_ADMIN'
  | 'ROLE_TEACHER'
  | 'ROLE_PARENT'
  | 'ROLE_STUDENT'
  | 'GRADE'
  | 'CLASS';

export interface SeedPolicyDoc {
  title: string;
  fileName: string;
  audience: SeedPolicyAudience;
  gradeLevel?: number;
  className?: string;
  content: string;
}

export const DEFAULT_SCHOOL_POLICY_DOCS: SeedPolicyDoc[] = [
  // =========================================================================
  // NHÓM 1: ALL_SCHOOL (4 tài liệu dùng chung toàn trường)
  // =========================================================================
  {
    title: 'Nội quy Học sinh Tiểu học Kim Đồng & Quy định Đưa đón An toàn (2026–2027)',
    fileName: 'noi-quy-tieu-hoc-kim-dong-2026-2027.md',
    audience: 'ALL_SCHOOL',
    content: `# CHƯƠNG I: GIỜ GIẤC HỌC TẬP 2 BUỔI/NGÀY VÀ ĐIỂM DANH

Điều 1. Khung giờ học chính khóa (Mỗi tiết 35 phút)
- Buổi sáng: Phụ huynh đưa học sinh đến cổng trường từ 07:15 đến 07:30. Học sinh truy bài đầu giờ lúc 07:35, vào Tiết 1 lúc 07:45 và kết thúc Tiết 4 lúc 10:55.
- Nghỉ trưa và ăn bán trú: Học sinh ăn trưa từ 11:00 đến 11:45, ngủ trưa từ 11:50 đến 13:45 dưới sự quản nhiệm của cô giáo bán trú.
- Buổi chiều: Vào Tiết 5 lúc 14:00, kết thúc Tiết 7 lúc 16:15 (Khối 1 và Khối 2 tan học sớm hơn lúc 16:05 để tránh ùn tắc cổng trường).
- Giáo viên chủ nhiệm điểm danh 1-chạm trên Classo trước 08:00 sáng; trạng thái Có mặt, Đi muộn, Vắng có phép hoặc Vắng không phép được gửi tức thì về máy Phụ huynh.

Điều 2. Quy định đưa đón học sinh an toàn tại cổng trường
- Phân làn đón con: Cổng Chính (Số 15 Phố Kim Đồng) dành cho Khối 1, Khối 2 và Khối 3; Cổng Phụ (Ngõ 18 Kim Đồng) dành cho Khối 4 và Khối 5.
- Phụ huynh xếp xe gọn gàng ngoài vạch vàng, không đỗ xe chắn lòng cổng.
- Giáo viên chủ nhiệm chỉ bàn giao học sinh cho Bố, Mẹ hoặc người thân đã đăng ký ủy quyền trên Classo. Nếu nhờ người khác đón hộ đột xuất, Phụ huynh phải nhắn tin xác nhận kèm họ tên và SĐT người đón cho GVCN trước 15:30.

# CHƯƠNG II: ĐỒNG PHỤC, ĐỒ DÙNG VÀ KỶ LUẬT TÍCH CỰC

Điều 3. Quy định đồng phục học sinh Tiểu học Kim Đồng
- Thứ Hai chào cờ và ngày lễ: Áo sơ mi trắng có logo trường, quần/chân váy xanh tím than, thắt khăn quàng đỏ đối với Đội viên (Khối 4, 5) và đeo thẻ học sinh.
- Thứ Ba đến Thứ Sáu: Áo polo đồng phục xanh trắng, đi giày thể thao hoặc dép có quai hậu. Ngày có tiết Giáo dục Thể chất mặc đồng phục thể dục và mang bình nước cá nhân có ghi tên, lớp.

Điều 4. Đồng hồ định vị và kỷ luật tích cực
- Học sinh không mang điện thoại di động hay đồ chơi nguy hiểm đến trường. Đồng hồ định vị trẻ em phải bật chế độ "Trong lớp học" từ 07:45 đến 16:15.
- Trường Tiểu học Kim Đồng áp dụng kỷ luật tích cực, không hạ hạnh kiểm học sinh cấp 1; cuối tuần GVCN trao Phiếu Bé Ngoan và Sao Tích Cực cho học sinh chăm ngoan.`,
  },
  {
    title: 'Quy chế Đánh giá Học sinh Tiểu học (Thông tư 27/2020/TT-BGDĐT)',
    fileName: 'quy-che-danh-gia-thong-tu-27.md',
    audience: 'ALL_SCHOOL',
    content: `# MỤC 1: NGUYÊN TẮC ĐÁNH GIÁ HỌC SINH TIỂU HỌC

Điều 1. Kết hợp nhận xét thường xuyên và điểm kiểm tra định kỳ nguyên (0–10)
- Thực hiện Thông tư 27/2020/TT-BGDĐT, học sinh được đánh giá thường xuyên bằng lời nhận xét động viên, chỉ rõ ưu điểm và nội dung cần rèn luyện.
- Các môn kiểm tra định kỳ bằng điểm nguyên (không cho điểm thập phân):
  + Lớp 1, 2, 3: Toán, Tiếng Việt (cuối HK1 và cuối năm). Lớp 3 có thêm Tiếng Anh, Tin học & Công nghệ.
  + Lớp 4, 5: Toán, Tiếng Việt (giữa kỳ và cuối kỳ); Tiếng Anh, Khoa học, Lịch sử & Địa lí, Tin học & Công nghệ (cuối kỳ).
- Các môn đánh giá hoàn toàn bằng nhận xét (mức Hoàn thành tốt - T, Hoàn thành - H, Chưa hoàn thành - C): Đạo đức, Tự nhiên & Xã hội, Giáo dục Thể chất, Nghệ thuật, Hoạt động Trải nghiệm.

Điều 2. Đánh giá 5 Phẩm chất chủ yếu và 3 Năng lực cốt lõi
- 5 Phẩm chất: Yêu nước, Nhân ái, Chăm chỉ, Trung thực, Trách nhiệm.
- 3 Năng lực chung: Tự chủ và tự học, Giao tiếp và hợp tác, Giải quyết vấn đề và sáng tạo.
- Xếp theo 3 mức: Tốt (T), Đạt (Đ), Cần cố gắng (C).

# MỤC 2: TIÊU CHUẨN KHEN THƯỞNG CUỐI NĂM HỌC

Điều 3. Danh hiệu "Học sinh Xuất sắc"
- Tất cả các môn học và hoạt động giáo dục đạt mức Hoàn thành tốt (T).
- Tất cả 5 phẩm chất và 3 năng lực đạt mức Tốt (T).
- Bài kiểm tra định kỳ cuối năm học của tất cả các môn có điểm số đều đạt từ 9 điểm trở lên (9 hoặc 10 điểm).

Điều 4. Danh hiệu "Học sinh Tiêu biểu" và bảo mật học bạ
- Dành cho học sinh có thành tích nổi bật ít nhất 1 môn học hoặc tiến bộ rõ rệt về phẩm chất, năng lực và được tập thể lớp công nhận.
- Học bạ và điểm số được bảo mật tuyệt đối theo Nghị định 13/2023/NĐ-CP; nhà trường không công khai bảng xếp hạng thứ bậc học sinh giữa lớp.`,
  },
  {
    title: 'Quy định Bán trú, Thực đơn Dinh dưỡng Tuần & Dị ứng Thực phẩm',
    fileName: 'quy-dinh-ban-tru-thuc-don-dinh-duong.md',
    audience: 'ALL_SCHOOL',
    content: `# MỤC 1: CHI PHÍ BÁN TRÚ VÀ BÁO CẮT CƠM TRƯỚC 08:00

Điều 1. Chi phí suất ăn bán trú năm học 2026–2027
- Tiền ăn bán trú: 35.000 đồng/ngày (gồm 1 bữa trưa chính 3 món mặn–xào–canh + hoa quả tráng miệng và 1 bữa xế chiều lúc 14:35 gồm sữa tươi/sữa chua/bánh ngọt).
- Phí chăm sóc bán trú buổi trưa: 150.000 đồng/tháng. Quyết toán minh bạch theo số ngày ăn thực tế cuối tháng.

Điều 2. Quy định báo cắt cơm bán trú trong ngày
- Khi học sinh nghỉ học hoặc không ăn trưa tại trường, Phụ huynh BẮT BUỘC gửi Đơn xin nghỉ trên Classo hoặc báo GVCN trước 08:00 sáng.
- Hệ thống tự động chốt danh sách gửi Nhà bếp lúc 08:15 và hoàn trừ đủ 35.000 đồng/ngày. Báo sau 08:00 sáng không thể hoàn tiền ăn do thực phẩm đã sơ chế.

# MỤC 2: THỰC ĐƠN DINH DƯỠNG MẪU TRONG TUẦN

Điều 3. Thực đơn chuẩn 5 ngày (đảm bảo VSATTP)
- Thứ Hai: Gà kho gừng, đậu phụ sốt cà chua, canh rau cải thịt băm, chuối tiêu; Bữa xế: Sữa tươi TH True Milk.
- Thứ Ba: Cá thu sốt cà chua (lọc xương kỹ), trứng rán ngải cứu, canh bí đỏ hầm xương, dưa hấu; Bữa xế: Sữa chua nha đam.
- Thứ Tư: Bò hầm khoai tây cà rốt, su su xào tỏi, canh mồng tơi tôm khô, cam sành; Bữa xế: Bánh bông lan + sữa đậu nành.
- Thứ Năm: Tôm rim thịt ba chỉ, bắp cải luộc, canh chua cá lóc lọc xương, táo đỏ; Bữa xế: Cháo thịt bằm cà rốt.
- Thứ Sáu: Sườn xào chua ngọt, đậu cô ve xào thịt, canh rau ngót, ổi ngọt; Bữa xế: Sữa tươi + bánh quy bơ.

# MỤC 3: DỊ ỨNG THỰC PHẨM VÀ NGỦ TRƯA

Điều 4. Khay ăn riêng cho học sinh dị ứng và chăm sóc giấc ngủ
- Phụ huynh có con dị ứng hải sản, sữa bò, đậu phộng cần khai báo trong Hồ sơ Y tế và nhắn GVCN. Nhà bếp chuẩn bị khay riêng dán tên bé (thay hải sản bằng thịt nạc thăn/trứng) và lưu mẫu thức ăn 24 giờ.
- Phòng ngủ trưa điều hòa 2 chiều (26–27°C), chăn gối cá nhân gửi về giặt vào chiều Thứ Sáu hàng tuần.`,
  },
  {
    title: 'Kế hoạch Năm học 2026–2027, Lịch Kiểm tra Định kỳ & Sự kiện Toàn trường',
    fileName: 'ke-hoach-nam-hoc-tieu-hoc-2026-2027.md',
    audience: 'ALL_SCHOOL',
    content: `# MỤC 1: MỐC THỜI GIAN NĂM HỌC 2026–2027

Điều 1. Lịch tựu trường, học kỳ và nghỉ lễ
- Tựu trường Khối 1 (Tuần lễ làm quen): 24/08/2026. Khai giảng toàn trường: 05/09/2026.
- Học kỳ I: 05/09/2026 – 15/01/2027 (18 tuần). Học kỳ II: 18/01/2027 – 25/05/2027 (17 tuần). Bế giảng & Lễ ra trường Khối 5: 28/05/2027.
- Nghỉ Tết Dương lịch 2027: Thứ Sáu 01/01/2027 (đi học lại Thứ Hai 04/01/2027).

# MỤC 2: LỊCH KIỂM TRA ĐỊNH KỲ (KTĐK) HỌC KỲ I

Điều 2. Lịch kiểm tra tập trung
- Kiểm tra Giữa HK1 (Khối 4, 5): Tuần 10 (tháng 11/2026) môn Toán và Tiếng Việt.
- Kiểm tra Cuối HK1 (Khối 1–5):
  + Thứ Hai 21/12/2026 (08:00–08:40): Môn Toán (40 phút tại phòng học của lớp).
  + Thứ Ba 22/12/2026 (08:00–09:00): Môn Tiếng Việt (Đọc hiểu & Viết chính tả/Tập làm văn).
  + Thứ Tư 23/12/2026 (08:00–08:35): Tiếng Anh (Khối 3–5) và Khoa học / Lịch sử & Địa lí (Khối 4–5).

# MỤC 3: SỰ KIỆN VÀ HỘI THI NỔI BẬT

Điều 3. Hội thi và hoạt động trải nghiệm
- Hội thi "Viết chữ đẹp – Giữ vở sạch": Sáng Thứ Bảy 28/11/2026 cho Khối 1–5.
- Ngày hội Đọc sách "Trang sách tuổi thơ": Tháng 03/2027 tại Sân trường Kim Đồng.
- Khám sức khỏe, khám mắt & nha khoa định kỳ miễn phí cùng TTYT Quận Hoàng Mai vào đầu tháng 12/2026.
- Văn phòng Trường Tiểu học Kim Đồng: Số 15 Phố Kim Đồng, Giáp Bát, Hoàng Mai, Hà Nội · Email: c1kimdong@hanoiedu.vn · Hotline: 024.3864.1515.`,
  },

  // =========================================================================
  // NHÓM 2: ROLE_ADMIN (3 tài liệu CHỈ Ban Giám Hiệu / Hiệu trưởng được truy cập)
  // =========================================================================
  {
    title: 'Sổ tay Quản trị Ban Giám Hiệu — Cơ cấu Nhân sự & Phân công Chuyên môn',
    fileName: 'bgh-co-cau-nhan-su-phan-cong.md',
    audience: 'ROLE_ADMIN',
    content: `# MỤC 1: CƠ CẤU TỔ CHỨC VÀ ĐỊNH BIÊN GIÁO VIÊN TIỂU HỌC KIM ĐỒNG

Điều 1. Nguyên tắc phân công Giáo viên Chủ nhiệm (GVCN) và Giáo viên Chuyên biệt
- Theo Thông tư 20/2023/TT-BGDĐT về định biên trường Tiểu học dạy 2 buổi/ngày (tối đa 1,5 giáo viên/lớp), Trường Tiểu học Kim Đồng bố trí 11 cán bộ giáo viên: 1 Hiệu trưởng (Cô Nguyễn Thị Lan Hương), 6 GVCN phụ trách riêng 6 lớp (1A1, 2A1, 3A1, 4A1, 5A1, 5A2) và 4 Giáo viên Chuyên biệt.
- Tuyệt đối KHÔNG phân công 1 giáo viên làm chủ nhiệm 2 lớp cùng lúc để đảm bảo công tác quản nhiệm bán trú và theo sát tâm lý từng học sinh.
- GVCN phụ trách các môn nền tảng tại lớp mình: Toán, Tiếng Việt, Đạo đức, Tự nhiên & Xã hội (Khối 1–3) hoặc Khoa học, Lịch sử & Địa lí (Khối 4–5).
- 4 Giáo viên Chuyên biệt dạy xoay vòng toàn trường: Cô Đỗ Hải Yến (Tiếng Anh Khối 1–5), Thầy Bùi Quang Huy (Tin học & Công nghệ bắt buộc Khối 3–5), Thầy Nguyễn Tuấn Anh (Giáo dục Thể chất Khối 1–5), Cô Vũ Thu Hà (Nghệ thuật & Hoạt động Trải nghiệm Khối 1–5).

# MỤC 2: CHỈ TIÊU KPI ĐIỀU HÀNH HÀNG TUẦN CỦA BAN GIÁM HIỆU

Điều 2. Ngưỡng cảnh báo điều hành trên Dashboard Classo
- Tỷ lệ chuyên cần mục tiêu toàn trường: đạt từ 96,5% trở lên. Nếu lớp nào có tỷ lệ vắng > 10% trong ngày, BGH liên hệ ngay GVCN và Phòng Y tế để rà soát nguy cơ dịch bệnh học đường (cúm A, sốt xuất huyết, tay chân miệng).
- Thời hạn phê duyệt đơn xin nghỉ: 100% đơn nghỉ của phụ huynh phải được GVCN duyệt trước 08:15 sáng để đồng bộ suất ăn bán trú.
- Kiểm tra tiến độ nhập nhận xét Thông tư 27: hoàn tất trước ngày kết thúc học kỳ 3 ngày làm việc.`,
  },
  {
    title: 'Quy trình Kiểm toán Sổ điểm (Audit Trail), Bảo mật NĐ 13/2023 & Báo cáo Phòng GD&ĐT',
    fileName: 'bgh-kiem-toan-audit-bao-mat-nd13.md',
    audience: 'ROLE_ADMIN',
    content: `# MỤC 1: QUY TRÌNH KHÓA SỔ ĐIỂM VÀ KIỂM SOÁT AUDIT LOG

Điều 1. Quy chuẩn khóa sổ điểm Học kỳ và mở khóa khẩn cấp
- Sau khi kết thúc đợt kiểm tra định kỳ 5 ngày làm việc, Hiệu trưởng thực hiện thao tác Khóa sổ điểm Học kỳ tại phân hệ /admin/audit trên Classo.
- Khi sổ điểm đã khóa, toàn bộ tài khoản giáo viên bị chặn ghi đè điểm số và nhận xét. Trường hợp cần đính chính sai sót sau khóa sổ, GV gửi biên bản giải trình; Hiệu trưởng mở khóa tạm thời trong 24 giờ và hệ thống tự động ghi vết UNLOCK_GRADEBOOK, UPDATE_GRADE (kèm giá trị cũ, mới và lý do bắt buộc).

Điều 2. Rà soát Nhật ký Kiểm toán (Audit Trail) định kỳ Thứ Sáu
- Mỗi chiều Thứ Sáu, Ban Giám Hiệu rà soát 4 nhóm sự kiện nhạy cảm trong audit_logs: (1) Chỉnh sửa điểm sau khi đã lưu (UPDATE_GRADE), (2) Xuất danh sách hồ sơ học sinh ra Excel (EXPORT_STUDENTS), (3) Xóa hồ sơ học sinh (DELETE_STUDENT), (4) Truy vấn AI RAG (ASK_RAG) và nạp tài liệu mới (INGEST_DOCUMENT).

# MỤC 2: TUÂN THỦ NGHỊ ĐỊNH 13/2023/NĐ-CP VÀ BÁO CÁO PHÒNG GD&ĐT

Điều 3. Bảo vệ dữ liệu cá nhân trẻ em trên môi trường số
- Dữ liệu SĐT, địa chỉ, hồ sơ y tế, điểm số của 32 học sinh được cách ly tuyệt đối theo school_id và che danh tính (PII Masking) trước khi gửi sang mô hình AI bên ngoài.
- Nghiêm cấm xuất file Excel danh sách SĐT phụ huynh gửi lên nhóm chat công khai không có mật khẩu bảo vệ.

Điều 4. Lịch nộp báo cáo Phòng GD&ĐT Quận Hoàng Mai
- Báo cáo sĩ số và phổ cập giáo dục Tiểu học: ngày 25 hàng tháng.
- Báo cáo tổng hợp chất lượng giáo dục (tỷ lệ Hoàn thành tốt / Hoàn thành / Chưa hoàn thành) và xét hoàn thành chương trình Tiểu học Khối 5: trước 25/05/2027.`,
  },
  {
    title: 'Quy chế Tài chính Bán trú, Kiểm tra VSATTP & Xử lý Sự cố Y tế/An ninh (BGH)',
    fileName: 'bgh-tai-chinh-ban-tru-xu-ly-su-co.md',
    audience: 'ROLE_ADMIN',
    content: `# MỤC 1: QUẢN TRỊ BẾP ĂN BÁN TRÚ VÀ QUYẾT TOÁN MINH BẠCH

Điều 1. Quy trình kiểm thực 3 bước tại bếp ăn Trường Tiểu học Kim Đồng
- Bước 1 (06:15): Ban Giám Hiệu, Cán bộ Y tế và đại diện Ban đại diện CMHS ký biên bản kiểm tra nguồn gốc, hóa đơn thực phẩm tươi sống đầu vào.
- Bước 2 (10:15): Kiểm tra quy trình chế biến một chiều, nếm thử và lưu mẫu thức ăn 24 giờ trong tủ chuyên dụng niêm phong.
- Bước 3 (11:00): Chia suất ăn nóng tại lớp, đối chiếu danh sách học sinh dị ứng thực phẩm và danh sách cắt cơm chốt lúc 08:15 từ Classo.

Điều 2. Quyết toán thu chi bán trú hàng tháng
- Định mức 35.000đ/ngày ăn được chi 100% cho thực phẩm (28.000đ bữa trưa + 7.000đ bữa xế), công khai bảng quyết toán chi tiết trên Bảng tin trường vào ngày 05 tháng kế tiếp.

# MỤC 2: QUY TRÌNH XỬ LÝ SỰ CỐ KHẨN CẤP (Y TẾ / AN NINH CỔNG TRƯỜNG)

Điều 3. Ứng phó sự cố sức khỏe hoặc dịch bệnh học đường
- Nếu ghi nhận từ 2 học sinh cùng lớp nghỉ vì cúm A, tay chân miệng hoặc đau mắt đỏ trong vòng 3 ngày: BGH kích hoạt khử khuẩn Cloramin B toàn bộ lớp học cuối buổi chiều, thông báo khẩn theo phạm vi CLASS trên Classo và báo Trạm Y tế Phường Giáp Bát.
- Trường hợp chấn thương hoặc sốt cao > 39°C: Phòng Y tế sơ cứu ngay, gọi Phụ huynh và bố trí xe đưa đến Bệnh viện Bạch Mai / Bệnh viện Thanh Nhàn kèm cán bộ y tế đi cùng.`,
  },

  // =========================================================================
  // NHÓM 3: ROLE_TEACHER (3 tài liệu CHỈ Giáo viên & BGH được truy cập)
  // =========================================================================
  {
    title: 'Sổ tay Nghiệp vụ Giáo viên Chủ nhiệm & Giáo viên Chuyên biệt Tiểu học Kim Đồng',
    fileName: 'gv-so-tay-nghiep-vu-giao-vien.md',
    audience: 'ROLE_TEACHER',
    content: `# MỤC 1: LỊCH TRÌNH CÔNG VIỆC HÀNG NGÀY CỦA GIÁO VIÊN CHỦ NHIỆM

Điều 1. 4 mốc thời gian bắt buộc trên hệ thống Classo
- 07:35 – 08:00: Thực hiện Điểm danh 1-chạm tại /teacher/attendance, đồng thời kiểm tra và duyệt 100% đơn xin nghỉ học tại /teacher/leave-requests để hệ thống tự chốt cắt cơm bán trú lúc 08:15.
- 11:00 – 11:45: Tổ chức cho học sinh rửa tay, kiểm tra đúng khay cơm riêng của học sinh dị ứng thực phẩm, hỗ trợ cho uống thuốc theo đơn dặn của Phụ huynh (đối chiếu đúng tên & liều lượng).
- 16:05 – 16:30: Bàn giao học sinh đúng phụ huynh hoặc người được ủy quyền tại cổng quy định (Khối 1–3 Cổng Chính, Khối 4–5 Cổng Phụ).
- Cuối tuần (Thứ Sáu): Cập nhật nhận xét tiến bộ, giao Phiếu ôn tập cuối tuần nhẹ nhàng (15–20 phút) trên Classo và gửi tin nhắn tổng kết tuần cho lớp.

# MỤC 2: PHỐI HỢP GIỮA GVCN VÀ 4 GIÁO VIÊN CHUYÊN BIỆT

Điều 2. Quy chuẩn nhập điểm và nhận xét theo phân công giảng dạy
- Giáo viên chuyên biệt (Tiếng Anh, Tin học & Công nghệ, Thể chất, Nghệ thuật & HĐTN) chỉ nhập điểm/nhận xét đúng các lớp và môn được BGH phân công trên Classo.
- Khi cần sửa một con điểm KTĐK đã lưu, giáo viên bắt buộc điền rõ lý do (ví dụ: cộng lại điểm bài làm, phúc khảo) để hệ thống ghi Audit Log minh bạch.
- Sinh hoạt Tổ chuyên môn Khối: chiều Thứ Tư tuần 2 và tuần 4 hàng tháng lúc 16:30 tại Phòng Hội đồng.`,
  },
  {
    title: 'Ngân hàng Mẫu Nhận xét Học sinh Tiểu học theo Thông tư 27/2020/TT-BGDĐT',
    fileName: 'gv-mau-nhan-xet-thong-tu-27.md',
    audience: 'ROLE_TEACHER',
    content: `# MỤC 1: MẪU NHẬN XÉT MÔN TOÁN VÀ TIẾNG VIỆT (DÙNG NGAY TRÊN SỔ ĐIỂM)

Điều 1. Mẫu nhận xét Mức Hoàn thành tốt (T — Điểm 9–10)
- Môn Toán: "Con nắm vững kiến thức trọng tâm, tính toán nhanh, chính xác và có tư duy giải toán có lời văn sáng tạo. Cần tiếp tục phát huy tính cẩn thận khi trình bày bài."
- Môn Tiếng Việt: "Con đọc trôi chảy, diễn cảm, viết chữ đều đẹp, đúng chính tả; bài tập làm văn giàu hình ảnh, cảm xúc chân thật. Rất tích cực phát biểu xây dựng bài."

Điều 2. Mẫu nhận xét Mức Hoàn thành (H — Điểm 5–8)
- Môn Toán: "Con nắm được kiến thức cơ bản và biết vận dụng làm bài tập. Tuy nhiên đôi lúc còn nhầm lẫn khi tính nhẩm/đổi đơn vị đo; cần rèn thêm thói quen kiểm tra lại phép tính trước khi nộp bài."
- Môn Tiếng Việt: "Con đọc rõ ràng, nắm được nội dung bài học. Cần luyện viết nắn nót hơn ở các nét khuyết và đọc thêm sách truyện để mở rộng vốn từ diễn đạt."

Điều 3. Mẫu nhận xét Mức Chưa hoàn thành (C — Cần hỗ trợ thêm)
- "Con đã có cố gắng trong giờ học nhưng tốc độ tiếp thu bài còn chậm ở phần [ghi rõ phần]. Cô sẽ kèm thêm cho con vào giờ ôn buổi chiều và rất mong gia đình đồng hành luyện tập 15 phút mỗi tối."

# MỤC 2: MẪU NHẬN XÉT 5 PHẨM CHẤT, 3 NĂNG LỰC VÀ SOẠN TIN NHẮN PHỤ HUYNH

Điều 4. Mẫu nhận xét Phẩm chất – Năng lực cuối kỳ
- Mức Tốt (T): "Con ngoan ngoãn, lễ phép với thầy cô, hòa đồng biết giúp đỡ bạn bè; có ý thức tự giác học tập và giữ gìn vệ sinh lớp học rất tốt."
- Mức Đạt (Đ): "Con thực hiện tốt nội quy trường lớp, biết hợp tác với bạn trong hoạt động nhóm; cần mạnh dạn, tự tin hơn khi trình bày ý kiến trước lớp."
- Nguyên tắc soạn tin nhắn gửi Phụ huynh: Luôn mở đầu bằng lời khen ưu điểm cụ thể của bé, sau đó mới nêu nhẹ nhàng 1–2 điểm cần gia đình phối hợp hỗ trợ.`,
  },
  {
    title: 'Quy trình Điểm danh 08:00, Duyệt Đơn nghỉ, Dặn uống thuốc & Giao tiếp Phụ huynh (GV)',
    fileName: 'gv-quy-trinh-diem-danh-duyet-don-uong-thuoc.md',
    audience: 'ROLE_TEACHER',
    content: `# MỤC 1: XỬ LÝ ĐIỂM DANH VÀ ĐƠN XIN NGHỈ ĐỘT XUẤT

Điều 1. Trường hợp học sinh vắng mặt chưa có đơn lúc 08:00
- Nếu đến 08:00 sáng học sinh chưa tới lớp và chưa thấy đơn xin nghỉ trên Classo, GVCN lập tức đánh dấu "Vắng không phép" tạm thời và gọi điện trực tiếp cho Phụ huynh trong vòng 10 phút để xác nhận an toàn tuyệt đối cho trẻ.
- Khi Phụ huynh gửi đơn bổ sung, GVCN bấm "Phê duyệt" trên /teacher/leave-requests; hệ thống tự động đổi trạng thái sang "Vắng có phép" và đồng bộ lịch sử chuyên cần.

# MỤC 2: QUY TRÌNH NHẬN DẶN UỐNG THUỐC VÀ GIAO TIẾP PHỤ HUYNH

Điều 2. Kiểm tra 3 đúng khi cho học sinh uống thuốc trưa
- Chỉ nhận thuốc khi có lời dặn rõ ràng của Phụ huynh qua Chat Classo hoặc giấy dán ngoài túi thuốc.
- Thực hiện "3 Đúng" cùng cô quản nhiệm: Đúng họ tên học sinh – Đúng liều lượng từng cữ – Đúng thời điểm (trước/sau ăn trưa). Sau khi cho bé uống xong, nhắn xác nhận ngắn gọn cho Phụ huynh yên tâm.

Điều 3. Nguyên tắc trao đổi với Phụ huynh trên Classo Chat
- Khung giờ phản hồi tin nhắn: giờ ra chơi, giờ nghỉ trưa (12:00–13:15) hoặc sau 16:30 đến 21:00. Không sử dụng điện thoại trả lời tin nhắn trong lúc đang giảng bài trên lớp.`,
  },

  // =========================================================================
  // NHÓM 4: ROLE_PARENT (2 tài liệu CHỈ Phụ huynh & BGH được truy cập)
  // =========================================================================
  {
    title: 'Cẩm nang Phụ huynh Tiểu học Kim Đồng (Theo dõi đa con, Họp CMHS & Học phí)',
    fileName: 'ph-cam-nang-phu-huynh-kim-dong.md',
    audience: 'ROLE_PARENT',
    content: `# MỤC 1: THEO DÕI NHIỀU CON CÙNG TRƯỜNG TRÊN MỘT TÀI KHOẢN CLASSO

Điều 1. Chuyển đổi nhanh giữa các con trên Web và Mobile App
- Phụ huynh có từ 2 con trở lên học tại Trường Tiểu học Kim Đồng (ví dụ Anh Trần Văn Minh có bé Trần Minh Khang học lớp 5A1 và bé Trần Ngọc Hân học lớp 2A1) chỉ cần đăng nhập bằng 1 số điện thoại duy nhất.
- Tại Cổng Phụ huynh (/parent) hoặc Mobile App, Phụ huynh có thể xem đồng thời tình trạng điểm danh hôm nay, bảng điểm KTĐK, nhận xét GVCN, bài tập cuối tuần và gửi đơn xin nghỉ riêng cho từng con.

# MỤC 2: LỊCH HỌP PHỤ HUYNH, ĐÓNG PHÍ BÁN TRÚ VÀ PHỐI HỢP GVCN

Điều 2. Lịch họp Cha mẹ Học sinh năm học 2026–2027
- Có 3 kỳ họp chính: Đầu năm học (tháng 9), Sơ kết Học kỳ I (08:00 Chủ nhật ngày 13/12/2026 tại phòng học của từng lớp) và Tổng kết năm học (tháng 5/2027).
- Giáo viên chỉ trao đổi riêng kết quả học tập của từng bé với gia đình, không đọc tên phê bình học sinh trước tập thể.

Điều 3. Hướng dẫn đóng phí bán trú không dùng tiền mặt
- Học phí công lập bậc Tiểu học được miễn 100% theo quy định Nhà nước.
- Tiền ăn bán trú (35.000đ/ngày thực ăn) và phí chăm sóc bán trú (150.000đ/tháng) được thông báo vào ngày 05 hàng tháng, Phụ huynh chuyển khoản qua mã VietQR chính thức của Trường Tiểu học Kim Đồng ghi rõ cú pháp: "Họ tên HS - Lớp - Tiền ăn tháng".`,
  },
  {
    title: 'Hướng dẫn Phụ huynh Xin nghỉ học, Dặn uống thuốc & Chăm sóc Sức khỏe Học đường',
    fileName: 'ph-huong-dan-nghi-hoc-y-te-suc-khoe.md',
    audience: 'ROLE_PARENT',
    content: `# MỤC 1: QUY TRÌNH XIN PHÉP NGHỈ HỌC VÀ CẮT CƠM BÁN TRÚ

Điều 1. Gửi đơn trực tuyến trên Classo
- Chỉ Phụ huynh mới có quyền tạo Đơn xin nghỉ học cho con tại mục "Xin nghỉ học" (/parent/leave-requests hoặc App Mobile) theo Nghị định 13/2023/NĐ-CP.
- Gửi đơn trước 07:30 sáng để GVCN điểm danh kịp thời, và BẮT BUỘC trước 08:00 sáng để nhà bếp tự động cắt cơm và hoàn đủ 35.000đ tiền ăn ngày nghỉ.
- Nếu bé nghỉ vì bệnh truyền nhiễm (cúm A, thủy đậu, tay chân miệng, đau mắt đỏ, sốt xuất huyết), vui lòng chụp ảnh đơn khám bác sĩ đính kèm trên đơn để trường chủ động khử khuẩn lớp.

# MỤC 2: DẶN UỐNG THUỐC, PHÒNG CHỐNG CẬN THỊ VÀ LIÊN HỆ Y TẾ

Điều 2. Cách gửi thuốc đúng quy chuẩn cho cô giáo
- Chia sẵn thuốc theo từng cữ uống, ghi rõ ngoài túi: Họ tên bé, Lớp, uống trước hay sau ăn trưa, đồng thời nhắn xác nhận qua Classo Chat 1-1 cho GVCN.

Điều 3. Chăm sóc thị lực và liên hệ Phòng Y tế
- Phòng Y tế Tầng 1 Nhà A trực 07:15–16:45 (Hotline: 024.3864.1515). Nhà trường phối hợp TTYT Quận Hoàng Mai khám mắt và nha khoa miễn phí cho 100% học sinh vào đầu tháng 12.
- Khuyến nghị gia đình áp dụng quy tắc 20-20-20 khi con học bài, hạn chế thiết bị điện tử dưới 45 phút/ngày và đảm bảo đèn học đủ ánh sáng.`,
  },

  // =========================================================================
  // NHÓM 5: ROLE_STUDENT (2 tài liệu CHỈ Học sinh & BGH được truy cập)
  // =========================================================================
  {
    title: 'Sổ tay Bé ngoan Kim Đồng — 5 Thói quen Tốt, An toàn Cổng trường & Thư viện Xanh',
    fileName: 'hs-so-tay-be-ngoan-thu-vien-xanh.md',
    audience: 'ROLE_STUDENT',
    content: `# MỤC 1: 5 THÓI QUEN BÉ NGOAN TIỂU HỌC KIM ĐỒNG

Điều 1. An toàn trong trường và khi tan học
- Thói quen 1: Đến trường đúng giờ (07:15–07:30), tươi cười chào bác bảo vệ, thầy cô và các bạn.
- Thói quen 2: Đi bộ sát lề phải trên hành lang, cầu thang; không chạy nhảy xô đẩy để giữ an toàn.
- Thói quen 3: Rửa tay bằng xà phòng trước khi ăn cơm bán trú và bỏ rác đúng ngăn phân loại.
- Thói quen 4: Khi tan học, nếu bố mẹ chưa kịp tới đón, con đứng chờ ngay trong sân trường cạnh phòng Bảo vệ hoặc đi cùng cô giáo chủ nhiệm; tuyệt đối không đi theo người lạ.
- Thói quen 5: Tự sắp xếp sách vở, hộp bút gọn gàng vào cặp sách mỗi tối theo Thời khóa biểu ngày hôm sau.

# MỤC 2: THƯ VIỆN XANH KIM ĐỒNG

Điều 2. Nội quy mượn truyện tại Thư viện Xanh
- Thư viện Xanh ở Tầng 1 Nhà B mở cửa từ 08:00 đến 16:00 các ngày trong tuần, có hơn 5.000 cuốn truyện tranh khoa học (Doraemon, Thần Đồng Đất Việt, Khoa học kỳ thú, truyện song ngữ Anh–Việt).
- Mỗi bạn được mượn tối đa 2 cuốn truyện trong 7 ngày bằng thẻ học sinh; nhớ giữ trang sách sạch đẹp và trả đúng hạn để nhận thêm Sao Đọc Sách cuối tháng!`,
  },
  {
    title: 'Hướng dẫn Ôn tập Kiểm tra Định kỳ & 4 Câu lạc bộ Năng khiếu sau giờ học (HS)',
    fileName: 'hs-on-tap-ktdk-va-clb-nang-khieu.md',
    audience: 'ROLE_STUDENT',
    content: `# MỤC 1: BÍ KÍP ÔN TẬP KIỂM TRA ĐỊNH KỲ ĐẠT ĐIỂM 9–10

Điều 1. Chuẩn bị đồ dùng và tâm lý thoải mái
- Trước ngày kiểm tra định kỳ (Toán, Tiếng Việt, Tiếng Anh, Khoa học), con chỉ cần ôn lại các phiếu luyện tập cô giáo giao trên mục Bài tập Classo và ngủ sớm trước 21:30.
- Đồ dùng cần mang vào giờ kiểm tra: Bút mực tím (Khối 2–5) hoặc bút chì 2B (Khối 1), thước kẻ, tẩy sạch, compa/ê-ke (Khối 4–5). Lưu ý không dùng bút xóa nước để bài làm luôn sạch đẹp.
- Mẹo làm bài đạt điểm cao: Đọc kỹ đề bài 2 lần, tính nháp cẩn thận rồi mới ghi đáp án, dành 5 phút cuối soát lại toàn bộ bài trước khi nộp.

# MỤC 2: 4 CÂU LẠC BỘ NĂNG KHIẾU SAU GIỜ HỌC (16:20 – 17:15)

Điều 2. Lịch sinh hoạt 4 CLB tại Trường Tiểu học Kim Đồng
- CLB Cờ Vua Trí Tuệ: Thứ Ba và Thứ Năm tại Phòng Đa năng (dành cho Khối 1–5).
- CLB Bóng đá & Bóng rổ Mini: Thứ Hai và Thứ Tư tại Sân Thể chất cùng Thầy Nguyễn Tuấn Anh (Khối 2–5).
- CLB Mỹ thuật Sáng tạo & Luyện chữ đẹp: Thứ Tư và Thứ Sáu tại Phòng Mỹ thuật cùng Cô Vũ Thu Hà (Khối 1–5).
- CLB Tiếng Anh Giao tiếp (English Kids Club): Thứ Ba và Thứ Sáu tại Phòng Ngoại ngữ cùng Cô Đỗ Hải Yến (Khối 1–5).`,
  },

  // =========================================================================
  // NHÓM 6: GRADE-SCOPED (2 tài liệu lọc đúng theo Khối 1 & Khối 5)
  // =========================================================================
  {
    title: 'Cẩm nang Khối 1 — Làm quen Lớp 1, Luyện đọc Tập viết & Tư thế Ngồi học',
    fileName: 'khoi-1-cam-nang-lam-quen-lop-1.md',
    audience: 'GRADE',
    gradeLevel: 1,
    content: `# MỤC 1: ĐỒNG HÀNH CÙNG BÉ KHỐI 1 TRONG NĂM HỌC ĐẦU TIÊN

Điều 1. Mục tiêu học tập trọng tâm Khối 1 (GVCN 1A1: Cô Phạm Ngọc Ánh)
- Học kỳ I Khối 1 tập trung nhận diện 29 chữ cái, ghép vần Tiếng Việt chuẩn, đếm và cộng trừ thành thạo trong phạm vi 10. Không tạo áp lực điểm số cho bé.
- Khối 1 tan học sớm lúc 16:05 tại Cổng Chính (Số 15 Phố Kim Đồng) để bố mẹ đón thuận tiện.

Điều 2. Rèn tư thế ngồi viết và cầm bút chuẩn cho học sinh Lớp 1
- Tư thế chuẩn: Lưng thẳng không tỳ ngực vào bàn, đầu hơi cúi, mắt cách vở 25–30 cm, hai chân đặt song song thoải mái.
- Cầm bút chì 2B bằng 3 ngón tay (cái, trỏ, giữa); mỗi tối bố mẹ chỉ cần cùng bé luyện đọc to 10–15 phút và khen ngợi sự cố gắng của con.`,
  },
  {
    title: 'Kế hoạch Ôn tập Cuối cấp Khối 5 & Chuẩn bị Chuyển cấp lên THCS',
    fileName: 'khoi-5-on-tap-cuoi-cap-chuyen-cap-thcs.md',
    audience: 'GRADE',
    gradeLevel: 5,
    content: `# MỤC 1: TRỌNG TÂM HỌC TẬP KHỐI 5 (LỚP 5A1 & 5A2)

Điều 1. Kiến thức cốt lõi chuẩn bị hoàn thành chương trình Tiểu học
- Toán Khối 5: Số thập phân, 4 phép tính với số thập phân, tỷ số phần trăm, diện tích/thể tích hình học và toán chuyển động đều.
- Tiếng Việt Khối 5: Đọc hiểu văn bản nâng cao, từ loại/câu ghép và viết bài văn tả cảnh, tả người, kể chuyện sáng tạo.
- Tiếng Anh Khối 5: Hoàn thành khung năng lực bậc 1 (Starters/Movers), tự tin giao tiếp các chủ đề trường học, gia đình, sở thích.

Điều 2. Mốc thời gian xét Hoàn thành Chương trình Tiểu học & Lễ Ra trường
- Kiểm tra Định kỳ Cuối năm Khối 5: tuần thứ 2 tháng 05/2027.
- Hoàn thiện Học bạ điện tử và cấp Giấy xác nhận hoàn thành chương trình Tiểu học phục vụ tuyển sinh lớp 6: ngày 25/05/2027.
- Lễ Tri ân và Trưởng thành học sinh Khối 5: sáng 28/05/2027 tại Sân trường Tiểu học Kim Đồng.`,
  },

  // =========================================================================
  // NHÓM 7: CLASS-SCOPED (2 tài liệu lọc đúng theo Lớp 5A1 & Lớp 2A1)
  // =========================================================================
  {
    title: 'Sổ tay Sinh hoạt Lớp 5A1 (GVCN Cô Trần Thị Mai — Phòng P.301 Nhà B)',
    fileName: 'lop-5a1-so-tay-sinh-hoat.md',
    audience: 'CLASS',
    className: '5A1',
    content: `# MỤC 1: THÔNG TIN CHUNG LỚP 5A1 NĂM HỌC 2026–2027

Điều 1. Giáo viên chủ nhiệm, phòng học và quy ước lớp 5A1
- Giáo viên chủ nhiệm: Cô Trần Thị Mai (SĐT nội bộ trên Classo: 0900000003). Phòng học: P.301 Tầng 3 Nhà B.
- Cổng đón học sinh Lớp 5A1: Cổng Phụ (Ngõ 18 Kim Đồng) lúc 16:15 hàng ngày.
- Ban cán sự lớp 5A1: Lớp trưởng Trần Minh Khang, Lớp phó Học tập Nguyễn Bảo Ngọc; các tổ trưởng xoay vòng trực nhật bảng và chăm sóc cây xanh ban công mỗi tuần.

Điều 2. Lịch sinh hoạt riêng của Lớp 5A1
- Tiết Sinh hoạt lớp & tổng kết Sao Tích Cực: Tiết 7 chiều Thứ Sáu hàng tuần.
- Phiếu ôn tập cuối tuần môn Toán & Tiếng Việt lớp 5A1 được Cô Trần Thị Mai giao vào chiều Thứ Sáu và nộp vào sáng Thứ Hai trên Classo.
- Họp Phụ huynh sơ kết Học kỳ I Lớp 5A1: 08:00 Chủ nhật ngày 13/12/2026 tại Phòng P.301 Nhà B.`,
  },
  {
    title: 'Sổ tay Sinh hoạt Lớp 2A1 (GVCN Cô Lê Thị Thu Trang — Phòng P.102 Nhà A)',
    fileName: 'lop-2a1-so-tay-sinh-hoat.md',
    audience: 'CLASS',
    className: '2A1',
    content: `# MỤC 1: THÔNG TIN CHUNG LỚP 2A1 NĂM HỌC 2026–2027

Điều 1. Giáo viên chủ nhiệm, phòng học và đón con Lớp 2A1
- Giáo viên chủ nhiệm: Cô Lê Thị Thu Trang. Phòng học: P.102 Tầng 1 Nhà A (thuận tiện di chuyển cho các bé Khối 2).
- Giờ tan học & cổng đón Lớp 2A1: 16:05 tại Cổng Chính (Số 15 Phố Kim Đồng).
- Phòng học có Góc Đọc Sách Mini với 80 cuốn truyện tranh thiếu nhi do phụ huynh lớp đóng góp; các bé đọc truyện 15 phút đầu giờ sáng và sau giờ ngủ trưa.

Điều 2. Phối hợp rèn luyện tại nhà cho học sinh Lớp 2A1
- Trọng tâm Học kỳ I Lớp 2A1: Thuộc bảng cộng trừ có nhớ trong phạm vi 100, viết chính tả đúng cỡ chữ nhỏ và đọc hiểu trôi chảy.
- Nhắc nhở bán trú: Phụ huynh nhớ gửi chăn gối sạch vào sáng Thứ Hai và nhận về giặt vào chiều Thứ Sáu tại tủ đồ cá nhân lớp 2A1.`,
  },
];
