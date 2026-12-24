import {
  AssessmentType,
  AttendanceStatus,
  LeaveStatus,
  PrismaClient,
  Role,
  SchoolStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Bắt đầu khởi tạo sạch 100% dữ liệu Trường Tiểu học Kim Đồng (Cấp 1 · Khối 1–5)...');

  // 0. Xóa sạch hoàn toàn dữ liệu cũ (bao gồm THPT-CVA cũ và dữ liệu trường cũ) để thay thế 100%
  console.log('🧹 Đang dọn sạch dữ liệu trường cũ (THPT Chu Văn An / dữ liệu cũ)...');
  await prisma.medicationLog.deleteMany({});
  await prisma.medicationRequest.deleteMany({});
  await prisma.tuitionPayment.deleteMany({});
  await prisma.tuitionInvoice.deleteMany({});
  await prisma.consentResponse.deleteMany({});
  await prisma.consentForm.deleteMany({});
  await prisma.notificationAcknowledgement.deleteMany({});
  await prisma.homeworkCompletion.deleteMany({});
  await prisma.homework.deleteMany({});
  await prisma.examSchedule.deleteMany({});
  await prisma.documentChunk.deleteMany({});
  await prisma.ragDocument.deleteMany({});
  await prisma.deviceToken.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.gradeEntry.deleteMany({});
  await prisma.leaveRequest.deleteMany({});
  await prisma.attendanceRecord.deleteMany({});
  await prisma.parentStudentRelation.deleteMany({});
  await prisma.classStudent.deleteMany({});
  await prisma.teacherAssignment.deleteMany({});
  await prisma.class.deleteMany({});
  await prisma.subject.deleteMany({});
  await prisma.semester.deleteMany({});
  await prisma.academicYear.deleteMany({});
  await prisma.student.deleteMany({});
  await prisma.teacher.deleteMany({});
  await prisma.userSchoolRole.deleteMany({});
  await prisma.school.deleteMany({});
  await prisma.user.deleteMany({});

  const defaultPassword = await argon2.hash('Password@123');

  // 1. Trường Tiểu học Kim Đồng (Tenant Cấp 1)
  const school = await prisma.school.create({
    data: {
      code: 'TH-KD',
      name: 'Trường Tiểu học Kim Đồng',
      address: 'Số 15 Phố Kim Đồng, Giáp Bát, Hoàng Mai, Hà Nội',
      phone: '02438641234',
      email: 'c1kimdong@hanoiedu.vn',
      status: SchoolStatus.ACTIVE,
      settings: {
        level: 'PRIMARY',
        gradeLevels: [1, 2, 3, 4, 5],
        evaluationCircular: 'Thông tư 27/2020/TT-BGDĐT',
        themeColor: '#1e40af',
        schoolYear: '2026-2027',
        lockedSemesters: [],
      },
    },
  });

  // 2. Niên khóa 2026-2027 & 2 Học kỳ
  const academicYear = await prisma.academicYear.create({
    data: {
      schoolId: school.id,
      name: '2026-2027',
      startDate: new Date('2026-09-05'),
      endDate: new Date('2027-05-31'),
      isCurrent: true,
    },
  });

  const semester1 = await prisma.semester.create({
    data: {
      academicYearId: academicYear.id,
      name: 'Học kỳ 1',
      startDate: new Date('2026-09-05'),
      endDate: new Date('2027-01-15'),
      isCurrent: true,
    },
  });

  await prisma.semester.create({
    data: {
      academicYearId: academicYear.id,
      name: 'Học kỳ 2',
      startDate: new Date('2027-01-18'),
      endDate: new Date('2027-05-31'),
      isCurrent: false,
    },
  });

  // 3. Ban Giám Hiệu (Hiệu trưởng — 0900000002)
  const principalUser = await prisma.user.create({
    data: {
      phone: '0900000002',
      email: 'hieutruong@kimdong.edu.vn',
      fullName: 'Cô Nguyễn Thị Lan Hương',
      gender: 'Nữ',
      passwordHash: defaultPassword,
    },
  });

  await prisma.userSchoolRole.create({
    data: {
      userId: principalUser.id,
      schoolId: school.id,
      role: Role.SCHOOL_ADMIN,
    },
  });

  // 4. Đội ngũ 10 Giáo viên chuẩn cơ cấu Trường Tiểu học:
  //    - 6 GVCN đứng lớp riêng biệt (1 GVCN / 1 lớp, dạy môn văn hóa cơ bản)
  //    - 4 GV Chuyên biệt (Tiếng Anh, Tin học & Công nghệ, Thể dục, Nghệ thuật & HĐTN)
  const teacherSeeds = [
    // 6 GVCN
    {
      phone: '0900000003',
      email: 'maitt@kimdong.edu.vn',
      fullName: 'Cô Trần Thị Mai',
      gender: 'Nữ',
      code: 'GV-CN-5A1',
      specialty: 'Giáo viên Tiểu học (Tổ trưởng Khối 5)',
      qualification: 'Cử nhân Giáo dục Tiểu học · Hạng II',
      homeroomClass: '5A1',
    },
    {
      phone: '0900000010',
      email: 'anhpn@kimdong.edu.vn',
      fullName: 'Cô Phạm Ngọc Ánh',
      gender: 'Nữ',
      code: 'GV-CN-1A1',
      specialty: 'Giáo viên Tiểu học (Tổ trưởng Khối 1)',
      qualification: 'Cử nhân Giáo dục Tiểu học · Hạng II',
      homeroomClass: '1A1',
    },
    {
      phone: '0900000011',
      email: 'thaovt@kimdong.edu.vn',
      fullName: 'Cô Vũ Thanh Thảo',
      gender: 'Nữ',
      code: 'GV-CN-2A1',
      specialty: 'Giáo viên Tiểu học (Khối 2)',
      qualification: 'Cử nhân Giáo dục Tiểu học · Hạng III',
      homeroomClass: '2A1',
    },
    {
      phone: '0900000012',
      email: 'phuongdm@kimdong.edu.vn',
      fullName: 'Cô Đặng Minh Phương',
      gender: 'Nữ',
      code: 'GV-CN-3A1',
      specialty: 'Giáo viên Tiểu học (Tổ trưởng Khối 3)',
      qualification: 'Thạc sĩ Giáo dục Tiểu học · Hạng II',
      homeroomClass: '3A1',
    },
    {
      phone: '0900000013',
      email: 'huylq@kimdong.edu.vn',
      fullName: 'Thầy Lê Quang Huy',
      gender: 'Nam',
      code: 'GV-CN-4A1',
      specialty: 'Giáo viên Tiểu học (Tổ trưởng Khối 4)',
      qualification: 'Cử nhân Giáo dục Tiểu học · Hạng II',
      homeroomClass: '4A1',
    },
    {
      phone: '0900000014',
      email: 'yenbh@kimdong.edu.vn',
      fullName: 'Cô Bùi Hải Yến',
      gender: 'Nữ',
      code: 'GV-CN-5A2',
      specialty: 'Giáo viên Tiểu học (Khối 5)',
      qualification: 'Cử nhân Giáo dục Tiểu học · Hạng III',
      homeroomClass: '5A2',
    },
    // 4 GV Chuyên biệt
    {
      phone: '0900000015',
      email: 'trangnt@kimdong.edu.vn',
      fullName: 'Cô Nguyễn Thu Trang',
      gender: 'Nữ',
      code: 'GV-BM-TA',
      specialty: 'Tiếng Anh Tiểu học',
      qualification: 'Cử nhân Sư phạm Tiếng Anh · IELTS 7.5',
      homeroomClass: null,
    },
    {
      phone: '0900000016',
      email: 'vietdh@kimdong.edu.vn',
      fullName: 'Thầy Đỗ Hoàng Việt',
      gender: 'Nam',
      code: 'GV-BM-THCN',
      specialty: 'Tin học và Công nghệ',
      qualification: 'Kỹ sư CNTT · Chứng chỉ Nghiệp vụ SP',
      homeroomClass: null,
    },
    {
      phone: '0900000017',
      email: 'quanhm@kimdong.edu.vn',
      fullName: 'Thầy Hoàng Minh Quân',
      gender: 'Nam',
      code: 'GV-BM-GDTC',
      specialty: 'Giáo dục Thể chất',
      qualification: 'Cử nhân Sư phạm Thể dục Thể thao',
      homeroomClass: null,
    },
    {
      phone: '0900000018',
      email: 'lanptn@kimdong.edu.vn',
      fullName: 'Cô Phan Thị Ngọc Lan',
      gender: 'Nữ',
      code: 'GV-BM-NT',
      specialty: 'Nghệ thuật (Âm nhạc, Mĩ thuật) & HĐTN',
      qualification: 'Cử nhân Sư phạm Âm nhạc – Mĩ thuật',
      homeroomClass: null,
    },
  ];

  const teacherByCode: Record<string, { teacherId: string; userId: string; fullName: string }> = {};
  for (const t of teacherSeeds) {
    const u = await prisma.user.create({
      data: {
        phone: t.phone,
        email: t.email,
        fullName: t.fullName,
        gender: t.gender,
        passwordHash: defaultPassword,
      },
    });
    await prisma.userSchoolRole.create({
      data: { userId: u.id, schoolId: school.id, role: Role.TEACHER },
    });
    const rec = await prisma.teacher.create({
      data: {
        schoolId: school.id,
        userId: u.id,
        teacherCode: t.code,
        specialtySubject: t.specialty,
        qualification: t.qualification,
      },
    });
    teacherByCode[t.code] = { teacherId: rec.id, userId: u.id, fullName: t.fullName };
  }

  // 5. 9 Môn học chuẩn Chương trình GDPT 2018 Tiểu học
  const subjectSeeds = [
    { code: 'TOAN', name: 'Toán', gradeLevel: 1 },
    { code: 'TV', name: 'Tiếng Việt', gradeLevel: 1 },
    { code: 'TA', name: 'Tiếng Anh', gradeLevel: 1 },
    { code: 'TNXH', name: 'Tự nhiên và Xã hội', gradeLevel: 1 },
    { code: 'KH', name: 'Khoa học', gradeLevel: 4 },
    { code: 'LSDL', name: 'Lịch sử và Địa lí', gradeLevel: 4 },
    { code: 'THCN', name: 'Tin học và Công nghệ', gradeLevel: 3 },
    { code: 'DD', name: 'Đạo đức', gradeLevel: 1 },
    { code: 'HDTN', name: 'Nghệ thuật & HĐTN', gradeLevel: 1 },
  ];

  const subjectByCode: Record<string, { id: string; name: string }> = {};
  for (const s of subjectSeeds) {
    const rec = await prisma.subject.create({
      data: { schoolId: school.id, code: s.code, name: s.name, gradeLevel: s.gradeLevel },
    });
    subjectByCode[s.code] = { id: rec.id, name: rec.name };
  }

  // 6. 6 Lớp học trải đều Khối 1 đến Khối 5 (mỗi lớp 1 GVCN riêng)
  const classSeeds = [
    { name: '1A1', gradeLevel: 1, room: 'P.101 (Nhà A)', homeroomCode: 'GV-CN-1A1' },
    { name: '2A1', gradeLevel: 2, room: 'P.102 (Nhà A)', homeroomCode: 'GV-CN-2A1' },
    { name: '3A1', gradeLevel: 3, room: 'P.201 (Nhà A)', homeroomCode: 'GV-CN-3A1' },
    { name: '4A1', gradeLevel: 4, room: 'P.202 (Nhà B)', homeroomCode: 'GV-CN-4A1' },
    { name: '5A1', gradeLevel: 5, room: 'P.301 (Nhà B)', homeroomCode: 'GV-CN-5A1' },
    { name: '5A2', gradeLevel: 5, room: 'P.302 (Nhà B)', homeroomCode: 'GV-CN-5A2' },
  ];

  const classByName: Record<string, { id: string; gradeLevel: number; homeroomCode: string }> = {};
  for (const c of classSeeds) {
    const rec = await prisma.class.create({
      data: {
        schoolId: school.id,
        academicYearId: academicYear.id,
        name: c.name,
        gradeLevel: c.gradeLevel,
        roomNumber: c.room,
        homeroomTeacherId: teacherByCode[c.homeroomCode].teacherId,
      },
    });
    classByName[c.name] = { id: rec.id, gradeLevel: c.gradeLevel, homeroomCode: c.homeroomCode };
  }

  // 7. Ma trận Phân công Giảng dạy chuẩn GDPT 2018 Tiểu học
  //    - Khối 1-2: GVCN dạy TOAN, TV, TNXH, DD; GV chuyên biệt dạy TA, HDTN
  //    - Khối 3:   GVCN dạy TOAN, TV, TNXH, DD; GV chuyên biệt dạy TA, THCN, HDTN
  //    - Khối 4-5: GVCN dạy TOAN, TV, KH, LSDL, DD; GV chuyên biệt dạy TA, THCN, HDTN
  for (const c of classSeeds) {
    const cls = classByName[c.name];
    const gvcnId = teacherByCode[c.homeroomCode].teacherId;

    const gvcnSubjects =
      c.gradeLevel <= 3 ? ['TOAN', 'TV', 'TNXH', 'DD'] : ['TOAN', 'TV', 'KH', 'LSDL', 'DD'];

    for (const subCode of gvcnSubjects) {
      await prisma.teacherAssignment.create({
        data: {
          teacherId: gvcnId,
          classId: cls.id,
          subjectId: subjectByCode[subCode].id,
        },
      });
    }

    // GV Chuyên biệt Tiếng Anh & Nghệ thuật/HĐTN dạy cả 6 lớp
    await prisma.teacherAssignment.create({
      data: {
        teacherId: teacherByCode['GV-BM-TA'].teacherId,
        classId: cls.id,
        subjectId: subjectByCode['TA'].id,
      },
    });
    await prisma.teacherAssignment.create({
      data: {
        teacherId: teacherByCode['GV-BM-NT'].teacherId,
        classId: cls.id,
        subjectId: subjectByCode['HDTN'].id,
      },
    });

    // GV Chuyên biệt Tin học & Công nghệ bắt buộc từ Khối 3 trở lên
    if (c.gradeLevel >= 3) {
      await prisma.teacherAssignment.create({
        data: {
          teacherId: teacherByCode['GV-BM-THCN'].teacherId,
          classId: cls.id,
          subjectId: subjectByCode['THCN'].id,
        },
      });
    }
  }

  // 8. 32 Học sinh trải đều từ Khối 1 đến Khối 5 & 27 Phụ huynh (có 5 gia đình 2 con cùng trường!)
  interface StudentSeed {
    code: string;
    fullName: string;
    gender: 'Nam' | 'Nữ';
    dob: string;
    className: string;
    studentPhone?: string;
    parentPhone: string;
    parentName: string;
    relationship: string;
    address: string;
    scores: { toan: number; tv: number; ta: number; kh?: number; lsdl?: number; thcn?: number };
    comment: string;
  }

  const studentSeeds: StudentSeed[] = [
    // ===== KHỐI 1 — LỚP 1A1 (6 học sinh · sinh 2020) =====
    {
      code: 'HS2026-101',
      fullName: 'Nguyễn Gia Bảo',
      gender: 'Nam',
      dob: '2020-03-14',
      className: '1A1',
      parentPhone: '0911000101',
      parentName: 'Chị Nguyễn Thị Thu Hà',
      relationship: 'Mẹ',
      address: 'Ngõ 24 Kim Đồng, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 9, ta: 9 },
      comment: 'Con đọc trơn tốt, biết cộng trừ phạm vi 10 nhanh, ngoan lễ phép.',
    },
    {
      code: 'HS2026-102',
      fullName: 'Lê Bảo An',
      gender: 'Nữ',
      dob: '2020-06-21',
      className: '1A1',
      parentPhone: '0911000102',
      parentName: 'Anh Lê Văn Dũng',
      relationship: 'Bố',
      address: 'Phố Giải Phóng, Hoàng Mai, Hà Nội',
      scores: { toan: 10, tv: 10, ta: 9 },
      comment: 'Chữ viết tròn đều, giữ vở sạch đẹp, rất tự tin khi phát biểu.',
    },
    {
      code: 'HS2026-103',
      fullName: 'Phạm Minh Quân',
      gender: 'Nam',
      dob: '2020-09-05',
      className: '1A1',
      parentPhone: '0911000103',
      parentName: 'Chị Phạm Hồng Nhung',
      relationship: 'Mẹ',
      address: 'KĐT Định Công, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 8, ta: 8 },
      comment: 'Con hòa đồng với bạn, cần luyện thêm nét khuyết trên khi viết chính tả.',
    },
    {
      code: 'HS2026-104',
      fullName: 'Đỗ Khánh Chi',
      gender: 'Nữ',
      dob: '2020-01-28',
      className: '1A1',
      parentPhone: '0911000104',
      parentName: 'Anh Đỗ Quốc Hưng',
      relationship: 'Bố',
      address: 'Phố Tân Mai, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 10, ta: 10 },
      comment: 'Đọc diễn cảm, phản xạ Tiếng Anh tốt, ăn bán trú ngoan.',
    },
    {
      code: 'HS2026-105',
      fullName: 'Hoàng Tuấn Kiệt',
      gender: 'Nam',
      dob: '2020-11-11',
      className: '1A1',
      parentPhone: '0911000105',
      parentName: 'Chị Hoàng Lan Anh',
      relationship: 'Mẹ',
      address: 'Ngõ 88 Giáp Nhị, Hoàng Mai, Hà Nội',
      scores: { toan: 7, tv: 8, ta: 8 },
      comment: 'Con tiến bộ rõ trong tháng 11, cần tập trung hơn khi làm phiếu Toán.',
    },
    {
      code: 'HS2026-106',
      fullName: 'Vũ Thảo Nhi',
      gender: 'Nữ',
      dob: '2020-04-19',
      className: '1A1',
      parentPhone: '0911000106',
      parentName: 'Chị Vũ Mỹ Linh',
      relationship: 'Mẹ',
      address: 'Phố Trương Định, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 9, ta: 9 },
      comment: 'Cẩn thận, biết tự soạn sách vở và giúp đỡ bạn cùng bàn.',
    },

    // ===== KHỐI 2 — LỚP 2A1 (5 học sinh · sinh 2019) =====
    {
      code: 'HS2026-201',
      fullName: 'Trần Ngọc Hân',
      gender: 'Nữ',
      dob: '2019-05-18',
      className: '2A1',
      parentPhone: '0900000004', // Gia đình 2 con: Em gái Trần Minh Khang (5A1)
      parentName: 'Anh Trần Văn Minh',
      relationship: 'Bố',
      address: 'Số 42 Kim Đồng, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 10, ta: 9 },
      comment: 'Bé Hân viết chữ rất đẹp, đọc to rõ ràng, yêu thích tiết Mĩ thuật và bán trú ăn hết suất.',
    },
    {
      code: 'HS2026-202',
      fullName: 'Nguyễn Đức Anh',
      gender: 'Nam',
      dob: '2019-02-09',
      className: '2A1',
      parentPhone: '0911000202',
      parentName: 'Anh Nguyễn Thành Công',
      relationship: 'Bố',
      address: 'Ngõ 120 Kim Giang, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 8, ta: 8 },
      comment: 'Tính nhẩm nhanh bảng cộng có nhớ, chữ viết cần chậm rãi hơn.',
    },
    {
      code: 'HS2026-203',
      fullName: 'Bùi Hà Vy',
      gender: 'Nữ',
      dob: '2019-08-25',
      className: '2A1',
      parentPhone: '0911000203',
      parentName: 'Chị Bùi Ngọc Diệp',
      relationship: 'Mẹ',
      address: 'Phố Linh Đàm, Hoàng Mai, Hà Nội',
      scores: { toan: 10, tv: 9, ta: 10 },
      comment: 'Hoàn thành tốt mọi bài tập trên lớp, tích cực tham gia hoạt động nhóm.',
    },
    {
      code: 'HS2026-204',
      fullName: 'Ngô Gia Huy',
      gender: 'Nam',
      dob: '2019-10-03',
      className: '2A1',
      parentPhone: '0911000204',
      parentName: 'Anh Ngô Quang Vinh',
      relationship: 'Bố',
      address: 'Phố Tam Trinh, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 7, ta: 8 },
      comment: 'Năng nổ giờ Thể dục, cần bố mẹ kèm đọc thêm 15 phút mỗi tối.',
    },
    {
      code: 'HS2026-205',
      fullName: 'Đinh Quỳnh Anh',
      gender: 'Nữ',
      dob: '2019-07-12',
      className: '2A1',
      parentPhone: '0911000101', // Gia đình 2 con #2 (chị của Nguyễn Gia Bảo 1A1)
      parentName: 'Chị Nguyễn Thị Thu Hà',
      relationship: 'Mẹ',
      address: 'Ngõ 24 Kim Đồng, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 9, ta: 9 },
      comment: 'Ngoan ngoãn, lễ phép, đạt giải khuyến khích Viết chữ đẹp cấp trường.',
    },

    // ===== KHỐI 3 — LỚP 3A1 (5 học sinh · sinh 2018) =====
    {
      code: 'HS2026-301',
      fullName: 'Trương Hoàng Long',
      gender: 'Nam',
      dob: '2018-04-08',
      className: '3A1',
      parentPhone: '0911000301',
      parentName: 'Anh Trương Mạnh Hùng',
      relationship: 'Bố',
      address: 'KĐT Linh Đàm, Hoàng Mai, Hà Nội',
      scores: { toan: 10, tv: 9, ta: 9, thcn: 10 },
      comment: 'Học giỏi Toán và Tin học, gõ phím 10 ngón rất nhanh, tư duy logic tốt.',
    },
    {
      code: 'HS2026-302',
      fullName: 'Nguyễn Phương Linh',
      gender: 'Nữ',
      dob: '2018-09-17',
      className: '3A1',
      parentPhone: '0911000302',
      parentName: 'Chị Nguyễn Minh Nguyệt',
      relationship: 'Mẹ',
      address: 'Phố Đại Từ, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 10, ta: 10, thcn: 9 },
      comment: 'Viết đoạn văn giàu cảm xúc, phát âm Tiếng Anh chuẩn, gương mẫu lớp phó học tập.',
    },
    {
      code: 'HS2026-303',
      fullName: 'Lý Bảo Nam',
      gender: 'Nam',
      dob: '2018-01-30',
      className: '3A1',
      parentPhone: '0911000303',
      parentName: 'Anh Lý Quốc Tuấn',
      relationship: 'Bố',
      address: 'Ngõ 66 Tân Mai, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 8, ta: 7, thcn: 9 },
      comment: 'Thuộc bảng nhân chia, cần ôn thêm từ vựng Tiếng Anh Unit 4–5.',
    },
    {
      code: 'HS2026-304',
      fullName: 'Phan Diệu Linh',
      gender: 'Nữ',
      dob: '2018-11-22',
      className: '3A1',
      parentPhone: '0911000304',
      parentName: 'Chị Phan Thanh Tâm',
      relationship: 'Mẹ',
      address: 'Phố Nguyễn An Ninh, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 9, ta: 9, thcn: 9 },
      comment: 'Chăm chỉ, làm bài tập về nhà đầy đủ, tích cực tham gia CLB Mĩ thuật.',
    },
    {
      code: 'HS2026-305',
      fullName: 'Đặng Quốc Khánh',
      gender: 'Nam',
      dob: '2018-06-02',
      className: '3A1',
      parentPhone: '0911000102', // Gia đình 2 con #3 (anh của Lê Bảo An 1A1)
      parentName: 'Anh Lê Văn Dũng',
      relationship: 'Bố',
      address: 'Phố Giải Phóng, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 9, ta: 8, thcn: 9 },
      comment: 'Hòa đồng, có tinh thần trách nhiệm khi trực nhật lớp.',
    },

    // ===== KHỐI 4 — LỚP 4A1 (5 học sinh · sinh 2017) =====
    {
      code: 'HS2026-401',
      fullName: 'Võ Minh Anh',
      gender: 'Nữ',
      dob: '2017-03-27',
      className: '4A1',
      parentPhone: '0911000401',
      parentName: 'Chị Võ Thị Kim Oanh',
      relationship: 'Mẹ',
      address: 'KĐT Gamuda, Hoàng Mai, Hà Nội',
      scores: { toan: 10, tv: 10, ta: 10, kh: 10, lsdl: 9, thcn: 10 },
      comment: 'Học sinh Xuất sắc tiêu biểu Khối 4, trình bày bài giải Toán khoa học.',
    },
    {
      code: 'HS2026-402',
      fullName: 'Tạ Quang Minh',
      gender: 'Nam',
      dob: '2017-07-14',
      className: '4A1',
      parentPhone: '0911000402',
      parentName: 'Anh Tạ Văn Kiên',
      relationship: 'Bố',
      address: 'Phố Yên Sở, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 8, ta: 9, kh: 9, lsdl: 8, thcn: 10 },
      comment: 'Đam mê môn Khoa học và lập trình Scratch, cần trau chuốt bài Tập làm văn miêu tả.',
    },
    {
      code: 'HS2026-403',
      fullName: 'Mai Ngọc Diệp',
      gender: 'Nữ',
      dob: '2017-10-19',
      className: '4A1',
      parentPhone: '0911000403',
      parentName: 'Chị Mai Hương Giang',
      relationship: 'Mẹ',
      address: 'Phố Thịnh Liệt, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 9, ta: 9, kh: 8, lsdl: 9, thcn: 8 },
      comment: 'Yêu thích Lịch sử & Địa lí, kể chuyện sinh động, luôn giúp đỡ bạn bè.',
    },
    {
      code: 'HS2026-404',
      fullName: 'Cao Hải Đăng',
      gender: 'Nam',
      dob: '2017-02-05',
      className: '4A1',
      parentPhone: '0911000404',
      parentName: 'Anh Cao Đức Thắng',
      relationship: 'Bố',
      address: 'Phố Trương Định, Hoàng Mai, Hà Nội',
      scores: { toan: 7, tv: 8, ta: 8, kh: 8, lsdl: 8, thcn: 9 },
      comment: 'Ngoan, trung thực, cần luyện thêm phép chia số có hai chữ số môn Toán.',
    },
    {
      code: 'HS2026-405',
      fullName: 'Hồ Bảo Trâm',
      gender: 'Nữ',
      dob: '2017-08-11',
      className: '4A1',
      parentPhone: '0911000103', // Gia đình 2 con #4 (chị của Phạm Minh Quân 1A1)
      parentName: 'Chị Phạm Hồng Nhung',
      relationship: 'Mẹ',
      address: 'KĐT Định Công, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 9, ta: 9, kh: 9, lsdl: 9, thcn: 9 },
      comment: 'Học đều tất cả các môn, tích cực tham gia Đội Sao Đỏ của trường.',
    },

    // ===== KHỐI 5 — LỚP 5A1 (6 học sinh · sinh 2016) =====
    {
      code: 'HS2026-501',
      fullName: 'Trần Minh Khang',
      gender: 'Nam',
      dob: '2016-05-12',
      className: '5A1',
      studentPhone: '0900000005', // Tài khoản Học sinh chuẩn để đăng nhập Cổng Học sinh!
      parentPhone: '0900000004', // Tài khoản Phụ huynh chuẩn (2 con: Khang 5A1 & Hân 2A1)!
      parentName: 'Anh Trần Văn Minh',
      relationship: 'Bố',
      address: 'Số 42 Kim Đồng, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 9, ta: 10, kh: 9, lsdl: 8, thcn: 10 },
      comment: 'Con tính toán số thập phân rất nhanh, giao tiếp Tiếng Anh tự tin; cần đọc kỹ các mốc sự kiện Lịch sử để đạt điểm tuyệt đối.',
    },
    {
      code: 'HS2026-502',
      fullName: 'Nguyễn Minh Châu',
      gender: 'Nữ',
      dob: '2016-02-19',
      className: '5A1',
      parentPhone: '0911000502',
      parentName: 'Chị Nguyễn Thu Thủy',
      relationship: 'Mẹ',
      address: 'Phố Kim Đồng, Hoàng Mai, Hà Nội',
      scores: { toan: 10, tv: 10, ta: 10, kh: 10, lsdl: 10, thcn: 10 },
      comment: 'Lớp trưởng gương mẫu, Học sinh Xuất sắc toàn diện, đạt giải Nhất Olympic Tiếng Anh cấp Quận.',
    },
    {
      code: 'HS2026-503',
      fullName: 'Lê Hoàng Bách',
      gender: 'Nam',
      dob: '2016-08-04',
      className: '5A1',
      parentPhone: '0911000503',
      parentName: 'Anh Lê Đình Nam',
      relationship: 'Bố',
      address: 'Ngõ 15 Giáp Bát, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 8, ta: 8, kh: 9, lsdl: 8, thcn: 9 },
      comment: 'Chăm chỉ, năng động trong CLB Bóng đá nhí, biết lập kế hoạch tự học cuối tuần.',
    },
    {
      code: 'HS2026-504',
      fullName: 'Phạm Hà Linh',
      gender: 'Nữ',
      dob: '2016-11-09',
      className: '5A1',
      parentPhone: '0911000504',
      parentName: 'Chị Phạm Thị Hoa',
      relationship: 'Mẹ',
      address: 'Phố Định Công Thượng, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 10, ta: 9, kh: 9, lsdl: 9, thcn: 9 },
      comment: 'Bài Tập làm văn tả cảnh có nhiều hình ảnh sáng tạo, chữ viết chuẩn đẹp.',
    },
    {
      code: 'HS2026-505',
      fullName: 'Đỗ Gia Hưng',
      gender: 'Nam',
      dob: '2016-04-23',
      className: '5A1',
      parentPhone: '0911000505',
      parentName: 'Anh Đỗ Văn Hải',
      relationship: 'Bố',
      address: 'Phố Tân Mai, Hoàng Mai, Hà Nội',
      scores: { toan: 7, tv: 7, ta: 8, kh: 8, lsdl: 7, thcn: 8 },
      comment: 'Con ngoan, lễ phép, cần ôn luyện thêm dạng toán tỉ số phần trăm và chính tả.',
    },
    {
      code: 'HS2026-506',
      fullName: 'Vũ Ngọc Ánh',
      gender: 'Nữ',
      dob: '2016-09-30',
      className: '5A1',
      parentPhone: '0911000104', // Gia đình 2 con #5 (chị của Đỗ Khánh Chi 1A1)
      parentName: 'Anh Đỗ Quốc Hưng',
      relationship: 'Bố',
      address: 'Phố Tân Mai, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 9, ta: 9, kh: 9, lsdl: 9, thcn: 10 },
      comment: 'Tự giác, có tinh thần hợp tác nhóm tốt, làm sản phẩm STEM rất khéo tay.',
    },

    // ===== KHỐI 5 — LỚP 5A2 (5 học sinh · sinh 2016) =====
    {
      code: 'HS2026-507',
      fullName: 'Hoàng Gia Khánh',
      gender: 'Nam',
      dob: '2016-01-15',
      className: '5A2',
      parentPhone: '0911000507',
      parentName: 'Anh Hoàng Văn Sơn',
      relationship: 'Bố',
      address: 'Phố Lĩnh Nam, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 8, ta: 9, kh: 9, lsdl: 9, thcn: 10 },
      comment: 'Hoàn thành tốt các bài KTĐK, nổi bật môn Tin học và Khoa học.',
    },
    {
      code: 'HS2026-508',
      fullName: 'Nguyễn Thảo My',
      gender: 'Nữ',
      dob: '2016-06-28',
      className: '5A2',
      parentPhone: '0911000508',
      parentName: 'Chị Nguyễn Hồng Hạnh',
      relationship: 'Mẹ',
      address: 'Phố Mai Động, Hoàng Mai, Hà Nội',
      scores: { toan: 9, tv: 10, ta: 9, kh: 9, lsdl: 10, thcn: 9 },
      comment: 'Học sinh Xuất sắc, tích cực tham gia Ngày hội Đọc sách và dẫn chương trình Chào cờ.',
    },
    {
      code: 'HS2026-509',
      fullName: 'Bùi Đức Minh',
      gender: 'Nam',
      dob: '2016-10-10',
      className: '5A2',
      parentPhone: '0911000509',
      parentName: 'Anh Bùi Quang Đạt',
      relationship: 'Bố',
      address: 'Phố Vĩnh Hưng, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 8, ta: 9, kh: 8, lsdl: 8, thcn: 9 },
      comment: 'Tiếp thu nhanh, thích thảo luận nhóm, cần giữ trật tự hơn trong giờ tự học.',
    },
    {
      code: 'HS2026-510',
      fullName: 'Trịnh Khánh Ngọc',
      gender: 'Nữ',
      dob: '2016-03-07',
      className: '5A2',
      parentPhone: '0911000510',
      parentName: 'Chị Trịnh Thị Yến',
      relationship: 'Mẹ',
      address: 'KĐT Linh Đàm, Hoàng Mai, Hà Nội',
      scores: { toan: 10, tv: 9, ta: 9, kh: 10, lsdl: 9, thcn: 9 },
      comment: 'Tư duy Toán xuất sắc, viết trình bày sạch sẽ, luôn sẵn sàng kèm bạn yếu hơn.',
    },
    {
      code: 'HS2026-511',
      fullName: 'Dương Thanh Tùng',
      gender: 'Nam',
      dob: '2016-12-01',
      className: '5A2',
      parentPhone: '0911000511',
      parentName: 'Anh Dương Quốc Bảo',
      relationship: 'Bố',
      address: 'Phố Giải Phóng, Hoàng Mai, Hà Nội',
      scores: { toan: 8, tv: 7, ta: 8, kh: 8, lsdl: 8, thcn: 9 },
      comment: 'Ngoan ngoãn, đi học chuyên cần, cần đọc thêm truyện thiếu nhi để mở rộng vốn từ.',
    },
  ];

  const parentUserByPhone: Record<string, string> = {};
  const studentByCode: Record<
    string,
    { id: string; classId: string; className: string; parentUserId: string; studentUserId: string | null }
  > = {};

  for (const s of studentSeeds) {
    // Tạo tài khoản Phụ huynh (gộp chung nếu gia đình có 2 con!)
    let parentUserId = parentUserByPhone[s.parentPhone];
    if (!parentUserId) {
      const pUser = await prisma.user.create({
        data: {
          phone: s.parentPhone,
          email: `ph.${s.parentPhone}@gmail.com`,
          fullName: s.parentName,
          passwordHash: defaultPassword,
        },
      });
      await prisma.userSchoolRole.create({
        data: { userId: pUser.id, schoolId: school.id, role: Role.PARENT },
      });
      parentUserId = pUser.id;
      parentUserByPhone[s.parentPhone] = parentUserId;
    }

    // Tạo tài khoản Học sinh (ưu tiên cho học sinh đại diện lớp 5A1: 0900000005)
    let studentUserId: string | null = null;
    if (s.studentPhone) {
      const sUser = await prisma.user.create({
        data: {
          phone: s.studentPhone,
          fullName: s.fullName,
          gender: s.gender,
          dateOfBirth: new Date(s.dob),
          passwordHash: defaultPassword,
        },
      });
      await prisma.userSchoolRole.create({
        data: { userId: sUser.id, schoolId: school.id, role: Role.STUDENT },
      });
      studentUserId = sUser.id;
    }

    const stu = await prisma.student.create({
      data: {
        schoolId: school.id,
        userId: studentUserId,
        studentCode: s.code,
        fullName: s.fullName,
        gender: s.gender,
        dateOfBirth: new Date(s.dob),
        address: s.address,
      },
    });

    const cls = classByName[s.className];
    await prisma.classStudent.create({
      data: { classId: cls.id, studentId: stu.id },
    });

    await prisma.parentStudentRelation.create({
      data: {
        parentId: parentUserId,
        studentId: stu.id,
        relationship: s.relationship,
        isPrimaryContact: true,
      },
    });

    studentByCode[s.code] = {
      id: stu.id,
      classId: cls.id,
      className: s.className,
      parentUserId,
      studentUserId,
    };

    // 9. Điểm Kiểm tra Định kỳ (thang điểm nguyên chuẩn Thông tư 27) + Nhận xét GV
    const gvcnUserId = teacherByCode[cls.homeroomCode].userId;
    const taUserId = teacherByCode['GV-BM-TA'].userId;
    const thcnUserId = teacherByCode['GV-BM-THCN'].userId;

    const gradeSpecs: Array<{
      subCode: string;
      score: number;
      enteredBy: string;
      comment?: string;
    }> = [
      { subCode: 'TOAN', score: s.scores.toan, enteredBy: gvcnUserId, comment: s.comment },
      { subCode: 'TV', score: s.scores.tv, enteredBy: gvcnUserId },
      { subCode: 'TA', score: s.scores.ta, enteredBy: taUserId },
    ];
    if (s.scores.kh !== undefined) {
      gradeSpecs.push({ subCode: 'KH', score: s.scores.kh, enteredBy: gvcnUserId });
    }
    if (s.scores.lsdl !== undefined) {
      gradeSpecs.push({ subCode: 'LSDL', score: s.scores.lsdl, enteredBy: gvcnUserId });
    }
    if (s.scores.thcn !== undefined) {
      gradeSpecs.push({ subCode: 'THCN', score: s.scores.thcn, enteredBy: thcnUserId });
    }

    for (const gs of gradeSpecs) {
      await prisma.gradeEntry.createMany({
        data: [
          {
            schoolId: school.id,
            studentId: stu.id,
            subjectId: subjectByCode[gs.subCode].id,
            semesterId: semester1.id,
            assessmentType: AssessmentType.MID_TERM,
            score: Math.max(6, Math.min(10, gs.score)),
            comment: gs.comment ?? null,
            enteredBy: gs.enteredBy,
          },
          {
            schoolId: school.id,
            studentId: stu.id,
            subjectId: subjectByCode[gs.subCode].id,
            semesterId: semester1.id,
            assessmentType: AssessmentType.FINAL_TERM,
            score: gs.score,
            comment: null,
            enteredBy: gs.enteredBy,
          },
        ],
      });
    }
  }

  // 10. Thời khóa biểu 2 buổi/ngày (35 phút/tiết) lưu trong School.settings.timetables
  const buildPrimaryTimetable = (
    clsName: string,
    gvcnName: string,
    gvcnId: string,
    room: string,
    gradeLevel: number,
  ) => {
    const sciName = gradeLevel <= 3 ? 'Tự nhiên và Xã hội' : 'Khoa học';
    const slots = [
      // Thứ 2
      { dayOfWeek: 2, period: 1, startTime: '07:30', endTime: '08:05', subjectName: 'Chào cờ & Sinh hoạt dưới cờ', teacherName: gvcnName, teacherId: gvcnId, room: 'Sân trường' },
      { dayOfWeek: 2, period: 2, startTime: '08:15', endTime: '08:50', subjectName: 'Tiếng Việt (Tập đọc)', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 2, period: 3, startTime: '09:10', endTime: '09:45', subjectName: 'Toán', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 2, period: 4, startTime: '09:55', endTime: '10:30', subjectName: 'Đạo đức', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 2, period: 5, startTime: '14:00', endTime: '14:35', subjectName: 'Tiếng Anh', teacherName: 'Cô Nguyễn Thu Trang', teacherId: teacherByCode['GV-BM-TA'].teacherId, room: 'Phòng Ngoại ngữ' },
      { dayOfWeek: 2, period: 6, startTime: '14:45', endTime: '15:20', subjectName: 'Nghệ thuật (Âm nhạc)', teacherName: 'Cô Phan Thị Ngọc Lan', teacherId: teacherByCode['GV-BM-NT'].teacherId, room: 'Phòng Âm nhạc' },
      { dayOfWeek: 2, period: 7, startTime: '15:30', endTime: '16:05', subjectName: 'Tự học & Ôn tập Toán', teacherName: gvcnName, teacherId: gvcnId, room },
      // Thứ 3
      { dayOfWeek: 3, period: 1, startTime: '07:30', endTime: '08:05', subjectName: 'Toán', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 3, period: 2, startTime: '08:15', endTime: '08:50', subjectName: 'Tiếng Việt (Chính tả)', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 3, period: 3, startTime: '09:10', endTime: '09:45', subjectName: sciName, teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 3, period: 4, startTime: '09:55', endTime: '10:30', subjectName: 'Giáo dục Thể chất', teacherName: 'Thầy Hoàng Minh Quân', teacherId: teacherByCode['GV-BM-GDTC'].teacherId, room: 'Sân thể chất' },
      { dayOfWeek: 3, period: 5, startTime: '14:00', endTime: '14:35', subjectName: gradeLevel >= 3 ? 'Tin học và Công nghệ' : 'Luyện viết chữ đẹp', teacherName: gradeLevel >= 3 ? 'Thầy Đỗ Hoàng Việt' : gvcnName, teacherId: gradeLevel >= 3 ? teacherByCode['GV-BM-THCN'].teacherId : gvcnId, room: gradeLevel >= 3 ? 'Phòng Tin học 1' : room },
      { dayOfWeek: 3, period: 6, startTime: '14:45', endTime: '15:20', subjectName: 'Tiếng Việt (Luyện đọc)', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 3, period: 7, startTime: '15:30', endTime: '16:05', subjectName: 'Hoạt động Thư viện', teacherName: gvcnName, teacherId: gvcnId, room: 'Thư viện trường' },
      // Thứ 4
      { dayOfWeek: 4, period: 1, startTime: '07:30', endTime: '08:05', subjectName: 'Tiếng Việt (Luyện từ & câu)', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 4, period: 2, startTime: '08:15', endTime: '08:50', subjectName: 'Toán', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 4, period: 3, startTime: '09:10', endTime: '09:45', subjectName: 'Tiếng Anh', teacherName: 'Cô Nguyễn Thu Trang', teacherId: teacherByCode['GV-BM-TA'].teacherId, room: 'Phòng Ngoại ngữ' },
      { dayOfWeek: 4, period: 4, startTime: '09:55', endTime: '10:30', subjectName: gradeLevel >= 4 ? 'Lịch sử và Địa lí' : 'Đọc thư viện', teacherName: gvcnName, teacherId: gvcnId, room: gradeLevel >= 4 ? room : 'Thư viện trường' },
      { dayOfWeek: 4, period: 5, startTime: '14:00', endTime: '14:35', subjectName: 'Giáo dục Thể chất', teacherName: 'Thầy Hoàng Minh Quân', teacherId: teacherByCode['GV-BM-GDTC'].teacherId, room: 'Sân thể chất' },
      { dayOfWeek: 4, period: 6, startTime: '14:45', endTime: '15:20', subjectName: 'Luyện Toán nâng cao', teacherName: gvcnName, teacherId: gvcnId, room },
      // Thứ 5
      { dayOfWeek: 5, period: 1, startTime: '07:30', endTime: '08:05', subjectName: 'Toán', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 5, period: 2, startTime: '08:15', endTime: '08:50', subjectName: 'Tiếng Việt (Tập làm văn)', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 5, period: 3, startTime: '09:10', endTime: '09:45', subjectName: sciName, teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 5, period: 4, startTime: '09:55', endTime: '10:30', subjectName: 'Nghệ thuật (Mĩ thuật)', teacherName: 'Cô Phan Thị Ngọc Lan', teacherId: teacherByCode['GV-BM-NT'].teacherId, room: 'Phòng Mĩ thuật' },
      { dayOfWeek: 5, period: 5, startTime: '14:00', endTime: '14:35', subjectName: 'Tiếng Anh (Giao tiếp)', teacherName: 'Cô Nguyễn Thu Trang', teacherId: teacherByCode['GV-BM-TA'].teacherId, room: 'Phòng Ngoại ngữ' },
      { dayOfWeek: 5, period: 6, startTime: '14:45', endTime: '15:20', subjectName: gradeLevel >= 3 ? 'Tin học và Công nghệ' : 'Kỹ năng sống', teacherName: gradeLevel >= 3 ? 'Thầy Đỗ Hoàng Việt' : gvcnName, teacherId: gradeLevel >= 3 ? teacherByCode['GV-BM-THCN'].teacherId : gvcnId, room: gradeLevel >= 3 ? 'Phòng Tin học 1' : room },
      { dayOfWeek: 5, period: 7, startTime: '15:30', endTime: '16:05', subjectName: 'Câu lạc bộ Năng khiếu', teacherName: 'Cô Phan Thị Ngọc Lan', teacherId: teacherByCode['GV-BM-NT'].teacherId, room: 'Phòng Mĩ thuật' },
      // Thứ 6
      { dayOfWeek: 6, period: 1, startTime: '07:30', endTime: '08:05', subjectName: 'Tiếng Việt (Kể chuyện)', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 6, period: 2, startTime: '08:15', endTime: '08:50', subjectName: 'Toán (Thực hành)', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 6, period: 3, startTime: '09:10', endTime: '09:45', subjectName: 'Tiếng Anh', teacherName: 'Cô Nguyễn Thu Trang', teacherId: teacherByCode['GV-BM-TA'].teacherId, room: 'Phòng Ngoại ngữ' },
      { dayOfWeek: 6, period: 4, startTime: '09:55', endTime: '10:30', subjectName: 'Hoạt động trải nghiệm & Sinh hoạt lớp', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 6, period: 5, startTime: '14:00', endTime: '14:35', subjectName: 'Ôn tập Tiếng Việt cuối tuần', teacherName: gvcnName, teacherId: gvcnId, room },
      { dayOfWeek: 6, period: 6, startTime: '14:45', endTime: '15:20', subjectName: 'Sinh hoạt Sao & Trao Phiếu Bé Ngoan', teacherName: gvcnName, teacherId: gvcnId, room },
    ];
    return slots.map((s) => ({ ...s, className: clsName }));
  };

  const timetables: Record<string, any[]> = {};
  for (const c of classSeeds) {
    const cls = classByName[c.name];
    const gvcn = teacherByCode[c.homeroomCode];
    timetables[cls.id] = buildPrimaryTimetable(c.name, gvcn.fullName, gvcn.teacherId, c.room, c.gradeLevel);
  }

  await prisma.school.update({
    where: { id: school.id },
    data: {
      settings: {
        level: 'PRIMARY',
        gradeLevels: [1, 2, 3, 4, 5],
        evaluationCircular: 'Thông tư 27/2020/TT-BGDĐT',
        themeColor: '#1e40af',
        schoolYear: '2026-2027',
        lockedSemesters: [],
        timetables,
      },
    },
  });

  // 11. Điểm danh hôm nay cho toàn bộ 32 học sinh (Có mặt, Đi muộn, Vắng có phép kèm cắt cơm bán trú)
  const todayUtc = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  for (const s of studentSeeds) {
    const rec = studentByCode[s.code];
    const cls = classByName[s.className];
    const recorderId = teacherByCode[cls.homeroomCode].userId;

    let status: AttendanceStatus = AttendanceStatus.PRESENT;
    let reason: string | null = null;
    if (s.code === 'HS2026-505') {
      status = AttendanceStatus.EXCUSED_ABSENCE;
      reason = 'Bé sốt nhẹ, gia đình đã báo cắt cơm bán trú trước 07:30';
    } else if (s.code === 'HS2026-105') {
      status = AttendanceStatus.LATE;
      reason = 'Trời mưa, phụ huynh đưa đến lúc 07:40';
    } else if (s.code === 'HS2026-303') {
      status = AttendanceStatus.EXCUSED_ABSENCE;
      reason = 'Bé đi tiêm phòng nhắc lại buổi sáng';
    }

    await prisma.attendanceRecord.create({
      data: {
        schoolId: school.id,
        studentId: rec.id,
        classId: rec.classId,
        date: todayUtc,
        status,
        reason,
        recordedBy: recorderId,
      },
    });
  }

  // 12. Đơn xin nghỉ học mẫu (1 đơn đã duyệt + 2 đơn đang chờ duyệt cho GVCN 5A1 & 1A1)
  await prisma.leaveRequest.createMany({
    data: [
      {
        schoolId: school.id,
        studentId: studentByCode['HS2026-501'].id,
        fromDate: new Date('2026-12-10T00:00:00.000Z'),
        toDate: new Date('2026-12-10T00:00:00.000Z'),
        reason: 'Bé Minh Khang đi khám răng định kỳ buổi sáng, xin phép nghỉ 1 buổi và cắt cơm bán trú.',
        status: LeaveStatus.APPROVED,
        reviewedBy: teacherByCode['GV-CN-5A1'].userId,
        reviewNote: 'Cô Mai đã duyệt đơn và báo nhà bếp cắt cơm bán trú cho con.',
        reviewedAt: new Date('2026-12-09T19:30:00.000Z'),
      },
      {
        schoolId: school.id,
        studentId: studentByCode['HS2026-503'].id,
        fromDate: new Date('2026-12-18T00:00:00.000Z'),
        toDate: new Date('2026-12-18T00:00:00.000Z'),
        reason: 'Gia đình có việc cưới hỏi ở quê, xin phép cho bé Hoàng Bách nghỉ ngày Thứ Sáu.',
        status: LeaveStatus.PENDING,
      },
      {
        schoolId: school.id,
        studentId: studentByCode['HS2026-103'].id,
        fromDate: new Date('2026-12-17T00:00:00.000Z'),
        toDate: new Date('2026-12-17T00:00:00.000Z'),
        reason: 'Bé Minh Quân hơi ho nhẹ, xin phép cho con ở nhà theo dõi và cắt cơm bán trú.',
        status: LeaveStatus.PENDING,
      },
    ],
  });

  // 13. Bài tập về nhà & Lịch Kiểm tra Định kỳ HK1 chuẩn Tiểu học
  const hw1 = await prisma.homework.create({
    data: {
      schoolId: school.id,
      classId: classByName['5A1'].id,
      subjectId: subjectByCode['TOAN'].id,
      title: 'Phiếu bài tập cuối tuần 14: Phép nhân chia số thập phân',
      description: 'Hoàn thành bài 1 đến bài 4 trong Phiếu ôn tập cuối tuần, trình bày sạch sẽ vào vở ô li.',
      dueDate: new Date('2026-12-20T00:00:00.000Z'),
      createdBy: teacherByCode['GV-CN-5A1'].userId,
    },
  });
  await prisma.homework.createMany({
    data: [
      {
        schoolId: school.id,
        classId: classByName['5A1'].id,
        subjectId: subjectByCode['TV'].id,
        title: 'Tập làm văn: Viết đoạn văn tả buổi sáng trên sân trường Kim Đồng',
        description: 'Viết khoảng 10–12 câu, chú ý sử dụng ít nhất 2 hình ảnh so sánh hoặc nhân hóa.',
        dueDate: new Date('2026-12-19T00:00:00.000Z'),
        createdBy: teacherByCode['GV-CN-5A1'].userId,
      },
      {
        schoolId: school.id,
        classId: classByName['5A1'].id,
        subjectId: subjectByCode['TA'].id,
        title: 'Nghe & luyện đọc Unit 6: Our School Rooms (Global Success 5)',
        description: 'Thực hành nói 5 câu giới thiệu các phòng học ở trường cùng bố mẹ.',
        dueDate: new Date('2026-12-21T00:00:00.000Z'),
        createdBy: teacherByCode['GV-BM-TA'].userId,
      },
      {
        schoolId: school.id,
        classId: classByName['1A1'].id,
        subjectId: subjectByCode['TV'].id,
        title: 'Luyện đọc bài 45 & viết 2 dòng chữ cỡ nhỡ trong vở Luyện viết',
        description: 'Bố mẹ ngồi cùng con đọc to 10 phút trước khi đi ngủ.',
        dueDate: new Date('2026-12-19T00:00:00.000Z'),
        createdBy: teacherByCode['GV-CN-1A1'].userId,
      },
    ],
  });
  await prisma.homeworkCompletion.create({
    data: {
      schoolId: school.id,
      homeworkId: hw1.id,
      studentId: studentByCode['HS2026-501'].id,
    },
  });

  await prisma.examSchedule.createMany({
    data: [
      {
        schoolId: school.id,
        gradeLevel: 5,
        subjectId: subjectByCode['TV'].id,
        semesterId: semester1.id,
        title: 'Kiểm tra Định kỳ Cuối HK1 — Tiếng Việt (Đọc hiểu & Viết)',
        examDate: new Date('2026-12-24T00:00:00.000Z'),
        timeSlot: '08:00 - 09:15',
        room: 'Phòng học lớp 5A1, 5A2',
        notes: 'Mang bút mực tím/xanh, thước kẻ, không dùng bút xóa.',
      },
      {
        schoolId: school.id,
        gradeLevel: 5,
        subjectId: subjectByCode['TOAN'].id,
        semesterId: semester1.id,
        title: 'Kiểm tra Định kỳ Cuối HK1 — Toán học',
        examDate: new Date('2026-12-25T00:00:00.000Z'),
        timeSlot: '08:00 - 08:40',
        room: 'Phòng học lớp 5A1, 5A2',
        notes: 'Thời gian làm bài 40 phút, chấm thang điểm 10 số nguyên theo Thông tư 27.',
      },
      {
        schoolId: school.id,
        gradeLevel: 5,
        subjectId: subjectByCode['TA'].id,
        semesterId: semester1.id,
        title: 'Kiểm tra Định kỳ Cuối HK1 — Tiếng Anh (Nghe - Đọc - Viết - Nói)',
        examDate: new Date('2026-12-28T00:00:00.000Z'),
        timeSlot: '08:00 - 08:40',
        room: 'Phòng Ngoại ngữ',
        notes: 'Mang bút chì 2B và tẩy.',
      },
    ],
  });

  // 14. Thông báo, Bảng tin (Feed) & Tin nhắn Chat chuẩn Tiểu học
  const encodeMeta = (plain: string, meta: Record<string, any>) =>
    `${plain}\n<!--CLASSO_META:${JSON.stringify(meta)}-->`;

  await prisma.notification.createMany({
    data: [
      {
        schoolId: school.id,
        senderId: principalUser.id,
        category: 'GENERAL',
        title: 'Thực đơn Bán trú Tuần 15 (14/12 – 18/12/2026) & Lưu ý cắt cơm',
        content: encodeMeta(
          'Thực đơn tuần này: T2 Gà rang gừng + Canh rau ngót + Chuối; T3 Thịt viên sốt cà chua + Canh bí đỏ + Sữa chua; T4 Cá basa kho tộ + Su su xào + Cam; T5 Tôm rim thịt + Canh cải + Sữa học đường; T6 Bò xào hành tây + Canh khoai tây + Táo. Quý phụ huynh báo cắt cơm trước 08:00 sáng trên Classo.',
          { targetScope: 'ALL_SCHOOL', priority: 'NORMAL', readBy: [] },
        ),
      },
      {
        schoolId: school.id,
        senderId: principalUser.id,
        category: 'EVENT',
        title: 'Lịch Khám sức khỏe Răng miệng & Mắt học đường toàn trường',
        content: encodeMeta(
          'Sáng Thứ Tư 23/12/2026, Trung tâm Y tế Quận Hoàng Mai phối hợp khám nha học đường và đo thị lực miễn phí cho toàn bộ học sinh từ Khối 1 đến Khối 5 tại Nhà Đa năng.',
          { targetScope: 'ALL_SCHOOL', priority: 'NORMAL', readBy: [] },
        ),
      },
      {
        schoolId: school.id,
        senderId: teacherByCode['GV-CN-5A1'].userId,
        category: 'ACADEMIC',
        title: 'Nhắc lịch Kiểm tra Định kỳ Cuối HK1 & Ôn tập Lớp 5A1',
        content: encodeMeta(
          'Kính gửi Quý phụ huynh lớp 5A1, tuần tới các con bắt đầu Kiểm tra Định kỳ cuối Học kỳ 1 (Tiếng Việt 24/12, Toán 25/12, Tiếng Anh 28/12). Kính nhờ bố mẹ nhắc con đi ngủ sớm trước 21:30 và mang đủ bút mực, thước kẻ.',
          {
            targetScope: 'CLASS',
            targetClassId: classByName['5A1'].id,
            targetClassName: '5A1',
            priority: 'URGENT',
            readBy: [],
            requireAcknowledge: true,
            acknowledgedBy: [],
          },
        ),
      },
      {
        schoolId: school.id,
        senderId: principalUser.id,
        category: 'URGENT',
        title: 'Thông báo lịch Họp Phụ huynh Cuối Học kỳ 1 (Yêu cầu xác nhận đã đọc)',
        content: encodeMeta(
          'Kính mời Quý phụ huynh tham dự buổi Họp Phụ huynh Cuối Học kỳ 1 vào lúc 08:00 Chủ nhật ngày 03/01/2027 tại phòng học của lớp. Kính đề nghị Quý phụ huynh bấm "Tôi đã đọc và xác nhận" để Nhà trường tổng hợp danh sách.',
          {
            targetScope: 'ALL_SCHOOL',
            priority: 'URGENT',
            readBy: [principalUser.id],
            requireAcknowledge: true,
            acknowledgedBy: [],
          },
        ),
      },
      {
        schoolId: school.id,
        senderId: principalUser.id,
        category: 'FEED_POST',
        title: 'Phát động Hội thi "Giữ vở sạch – Viết chữ đẹp" & Ngày hội Đọc sách 2026',
        content: `Nhằm rèn luyện tính cẩn thận và niềm yêu thích đọc sách cho học sinh Tiểu học, Trường Tiểu học Kim Đồng tổ chức Hội thi Viết chữ đẹp các khối 1–5 vào ngày 29/12/2026 và Ngày hội Đọc sách Gia đình tại sân trường.\n<!--CLASSO_FEED:${JSON.stringify({ tags: ['Sự kiện', 'Tiểu học'], pinned: true, likes: [principalUser.id, parentUserByPhone['0900000004']], comments: [] })}-->`,
      },
      {
        schoolId: school.id,
        senderId: teacherByCode['GV-CN-5A1'].userId,
        category: 'FEED_POST',
        title: 'Chúc mừng tập thể Lớp 5A1 đạt Cờ Thi đua Chuyên cần tháng 11',
        content: `Cảm ơn Quý phụ huynh lớp 5A1 đã luôn phối hợp đưa đón các con đúng giờ, đảm bảo an toàn cổng trường và giúp lớp đạt tỷ lệ chuyên cần 99.1% trong tháng 11!\n<!--CLASSO_FEED:${JSON.stringify({ tags: ['Thi đua', 'Lớp 5A1'], pinned: false, likes: [parentUserByPhone['0900000004']], comments: [] })}-->`,
      },
      {
        schoolId: school.id,
        senderId: teacherByCode['GV-CN-5A1'].userId,
        category: 'CHAT_MESSAGE',
        title: `class:${classByName['5A1'].id}`,
        content: `Chào Quý phụ huynh lớp 5A1! Chiều nay cô đã phát Phiếu ôn tập cuối tuần 14 cho các con, bố mẹ xem mục Bài tập trên Classo để đồng hành cùng con nhé ạ!\n<!--CLASSO_CHAT:${JSON.stringify({ roomType: 'CLASS', classId: classByName['5A1'].id, senderRole: 'TEACHER', attachments: [], readBy: [teacherByCode['GV-CN-5A1'].userId] })}-->`,
      },
    ],
  });

  // =========================================================================
  // 14. DỮ LIỆU MẪU MỞ RỘNG CỔNG PHỤ HUYNH (Y TẾ, PHIẾU ĐỒNG Ý, HỌC PHÍ, DẶN THUỐC)
  // =========================================================================
  const nurseUser = await prisma.user.upsert({
    where: { phone: '0900000006' },
    update: { fullName: 'Cô Nguyễn Thị Hạnh (Y tế trường)' },
    create: {
      phone: '0900000006',
      email: 'yte.kimdong@classo.vn',
      passwordHash: defaultPassword,
      fullName: 'Cô Nguyễn Thị Hạnh (Y tế trường)',
      gender: 'Nữ',
    },
  });
  await prisma.userSchoolRole.upsert({
    where: {
      userId_schoolId_role: {
        userId: nurseUser.id,
        schoolId: school.id,
        role: Role.SCHOOL_NURSE,
      },
    },
    update: {},
    create: {
      userId: nurseUser.id,
      schoolId: school.id,
      role: Role.SCHOOL_NURSE,
    },
  });

  const existingConsents = await prisma.consentForm.count({ where: { schoolId: school.id } });
  if (existingConsents === 0) {
    const in5Days = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await prisma.consentForm.createMany({
      data: [
        {
          schoolId: school.id,
          title: 'Phiếu đồng ý tham gia dã ngoại thực tế Bảo tàng Thiên nhiên Việt Nam',
          description:
            'Kính gửi Quý phụ huynh lớp 5A1, nhà trường tổ chức chuyến tham quan học tập ngoại khóa cho khối 5 vào thứ Sáu tuần tới (08:00 – 15:30). Có xe đưa đón 45 chỗ và giáo viên + y tế đi cùng.',
          category: 'FIELD_TRIP',
          targetScope: 'CLASS',
          classId: classByName['5A1'].id,
          deadline: in5Days,
          status: 'OPEN',
          createdBy: teacherByCode['GV-CN-5A1'].userId,
        },
        {
          schoolId: school.id,
          title: 'Phiếu đồng ý Khám sức khỏe định kỳ & Đo thị lực Học kỳ 1',
          description:
            'Trung tâm Y tế Quận phối hợp cùng phòng Y tế trường tổ chức khám tổng quát (tai mũi họng, răng hàm mặt, thị lực, chiều cao – cân nặng) cho toàn thể học sinh.',
          category: 'HEALTH_CHECK',
          targetScope: 'ALL_SCHOOL',
          deadline: in7Days,
          status: 'OPEN',
          createdBy: principalUser.id,
        },
      ],
    });
  }

  const khangStudent = await prisma.student.findFirst({
    where: { schoolId: school.id, studentCode: 'HS2026-501' },
  });
  if (khangStudent) {
    await prisma.tuitionInvoice.upsert({
      where: { invoiceCode: 'CLS2612501A' },
      update: {},
      create: {
        schoolId: school.id,
        studentId: khangStudent.id,
        semesterId: semester1.id,
        invoiceCode: 'CLS2612501A',
        title: 'Học phí & Bán trú tháng 12/2026',
        items: [
          { name: 'Tiền ăn bán trú (22 buổi)', amount: 990000 },
          { name: 'Chăm sóc bán trú & cơ sở vật chất', amount: 460000 },
          { name: 'Tiếng Anh tăng cường với GV bản ngữ', amount: 400000 },
        ],
        totalAmount: 1850000,
        paidAmount: 0,
        dueDate: new Date('2026-12-31T00:00:00.000Z'),
        status: 'UNPAID',
        createdBy: principalUser.id,
      },
    });

    const existingMed = await prisma.medicationRequest.count({
      where: { schoolId: school.id, studentId: khangStudent.id },
    });
    if (existingMed === 0) {
      const today = new Date();
      const startD = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
      const endD = new Date(startD.getTime() + 3 * 24 * 60 * 60 * 1000);
      const samplePrescriptionSvg =
        'data:image/svg+xml;utf8,' +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220" viewBox="0 0 420 220"><rect width="420" height="220" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/><text x="20" y="34" font-family="Arial" font-size="16" font-weight="bold" fill="#0f172a">ĐƠN THUỐC BÁC SĨ (MẪU DEMO)</text><text x="20" y="64" font-family="Arial" font-size="13" fill="#334155">Bệnh nhi: Trần Minh Khang — Lớp 5A1</text><text x="20" y="96" font-family="Arial" font-size="13" fill="#0f172a">1. Siro ho thảo dược Prospan: 5ml sau ăn trưa</text><text x="20" y="122" font-family="Arial" font-size="13" fill="#0f172a">2. Vitamin C 100mg: 1 viên buổi sáng</text><text x="20" y="164" font-family="Arial" font-size="12" fill="#64748b">Bác sĩ ký tên: BS. Nguyễn Minh Quân — BV Nhi TW</text></svg>',
        );

      await prisma.medicationRequest.create({
        data: {
          schoolId: school.id,
          studentId: khangStudent.id,
          parentId: parentUserByPhone['0900000004'],
          medicineName: 'Siro ho thảo dược Prospan + Vitamin C',
          dosage: '5ml siro sau khi ăn trưa 15 phút',
          scheduleTimes: ['11:30 - Sau ăn trưa'],
          startDate: startD,
          endDate: endD,
          prescriptionImageUrl: samplePrescriptionSvg,
          allergyNotes: 'Không dị ứng thuốc, uống thêm nước ấm.',
          status: 'PENDING_NURSE',
        },
      });
    }
  }

  const parentCount = Object.keys(parentUserByPhone).length;
  console.log('🎉 Hoàn tất khởi tạo 100% dữ liệu Trường Tiểu học Kim Đồng!');
  console.log('--------------------------------------------------');
  console.log(`Trường: ${school.name} (${school.code}) · Khối 1–5 (6 lớp)`);
  console.log(`Tổng số: 1 Hiệu trưởng · ${teacherSeeds.length} Giáo viên (6 GVCN + 4 GV Chuyên biệt) · ${subjectSeeds.length} Môn · ${studentSeeds.length} Học sinh · ${parentCount} Phụ huynh`);
  console.log('TÀI KHOẢN ĐĂNG NHẬP CHÍNH (Mật khẩu: Password@123):');
  console.log('1. Hiệu trưởng (BGH)  : 0900000002 (Cô Nguyễn Thị Lan Hương)');
  console.log('2. GVCN Lớp 5A1       : 0900000003 (Cô Trần Thị Mai)');
  console.log('3. GVCN Lớp 1A1       : 0900000010 (Cô Phạm Ngọc Ánh)');
  console.log('4. Phụ huynh (2 con)  : 0900000004 (Anh Trần Văn Minh — con Minh Khang 5A1 & Ngọc Hân 2A1)');
  console.log('5. Học sinh Lớp 5A1   : 0900000005 (Trần Minh Khang)');
  console.log('--------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
