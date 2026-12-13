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
  console.log('🌱 Starting comprehensive Classo database seed...');

  const defaultPassword = await argon2.hash('Password@123');

  // 1. Trường học mẫu (Tenant)
  const school = await prisma.school.upsert({
    where: { code: 'THPT-CVA' },
    update: {},
    create: {
      code: 'THPT-CVA',
      name: 'Trường THPT Chu Văn An',
      address: 'Số 10 Thụy Khuê, Tây Hồ, Hà Nội',
      phone: '02438233140',
      email: 'c3chuvanan@hanoiedu.vn',
      status: SchoolStatus.ACTIVE,
      settings: {
        themeColor: '#1e40af',
        schoolYear: '2026-2027',
        lockedSemesters: [],
      },
    },
  });

  // 2. Niên khóa & 2 Học kỳ (Idempotent lookup)
  let academicYear = await prisma.academicYear.findFirst({
    where: { schoolId: school.id, name: '2026-2027' },
  });
  if (!academicYear) {
    academicYear = await prisma.academicYear.create({
      data: {
        schoolId: school.id,
        name: '2026-2027',
        startDate: new Date('2026-09-05'),
        endDate: new Date('2027-05-31'),
        isCurrent: true,
      },
    });
  }

  let semester1 = await prisma.semester.findFirst({
    where: { academicYearId: academicYear.id, name: 'Học kỳ 1' },
  });
  if (!semester1) {
    semester1 = await prisma.semester.create({
      data: {
        academicYearId: academicYear.id,
        name: 'Học kỳ 1',
        startDate: new Date('2026-09-05'),
        endDate: new Date('2027-01-15'),
        isCurrent: true,
      },
    });
  }

  let semester2 = await prisma.semester.findFirst({
    where: { academicYearId: academicYear.id, name: 'Học kỳ 2' },
  });
  if (!semester2) {
    semester2 = await prisma.semester.create({
      data: {
        academicYearId: academicYear.id,
        name: 'Học kỳ 2',
        startDate: new Date('2027-01-18'),
        endDate: new Date('2027-05-31'),
        isCurrent: false,
      },
    });
  }

  // 3. Tài khoản BGH (School Admin)
  const schoolAdminUser = await prisma.user.upsert({
    where: { phone: '0900000002' },
    update: {},
    create: {
      phone: '0900000002',
      email: 'hieutruong@chuvanan.edu.vn',
      fullName: 'Thầy Lê Hoàng Nam',
      passwordHash: defaultPassword,
    },
  });

  await prisma.userSchoolRole.upsert({
    where: {
      userId_schoolId_role: {
        userId: schoolAdminUser.id,
        schoolId: school.id,
        role: Role.SCHOOL_ADMIN,
      },
    },
    update: {},
    create: {
      userId: schoolAdminUser.id,
      schoolId: school.id,
      role: Role.SCHOOL_ADMIN,
    },
  });

  // 4. Đội ngũ Giáo viên (3 GV)
  const teacherSeeds = [
    {
      phone: '0900000003',
      email: 'nguyenvana@chuvanan.edu.vn',
      fullName: 'Nguyễn Văn A',
      code: 'GV-TOAN-01',
      specialty: 'Toán học',
      qualification: 'Thạc sĩ Sư phạm Toán',
    },
    {
      phone: '0900000010',
      email: 'phamthuha@chuvanan.edu.vn',
      fullName: 'Phạm Thu Hà',
      code: 'GV-VAN-02',
      specialty: 'Ngữ Văn',
      qualification: 'Cử nhân Sư phạm Ngữ Văn',
    },
    {
      phone: '0900000011',
      email: 'lemaianh@chuvanan.edu.vn',
      fullName: 'Lê Mai Anh',
      code: 'GV-ANH-03',
      specialty: 'Tiếng Anh',
      qualification: 'Thạc sĩ Ngôn ngữ Anh',
    },
  ];

  const teachersByCode: Record<string, { id: string; userId: string; fullName: string }> = {};

  for (const ts of teacherSeeds) {
    const u = await prisma.user.upsert({
      where: { phone: ts.phone },
      update: {},
      create: {
        phone: ts.phone,
        email: ts.email,
        fullName: ts.fullName,
        passwordHash: defaultPassword,
      },
    });

    await prisma.userSchoolRole.upsert({
      where: {
        userId_schoolId_role: {
          userId: u.id,
          schoolId: school.id,
          role: Role.TEACHER,
        },
      },
      update: {},
      create: { userId: u.id, schoolId: school.id, role: Role.TEACHER },
    });

    const t = await prisma.teacher.upsert({
      where: { schoolId_teacherCode: { schoolId: school.id, teacherCode: ts.code } },
      update: {},
      create: {
        userId: u.id,
        schoolId: school.id,
        teacherCode: ts.code,
        specialtySubject: ts.specialty,
        qualification: ts.qualification,
      },
    });
    teachersByCode[ts.code] = { id: t.id, userId: u.id, fullName: ts.fullName };
  }

  // 5. Lớp học (4 lớp)
  const classSeeds = [
    { name: '10A1', gradeLevel: 10, room: 'Phòng A201', homeroom: teachersByCode['GV-TOAN-01'].id },
    { name: '10A2', gradeLevel: 10, room: 'Phòng A202', homeroom: teachersByCode['GV-VAN-02'].id },
    { name: '10A3', gradeLevel: 10, room: 'Phòng A203', homeroom: null },
    { name: '11A1', gradeLevel: 11, room: 'Phòng B101', homeroom: teachersByCode['GV-ANH-03'].id },
  ];

  const classesByName: Record<string, { id: string; name: string }> = {};
  for (const cs of classSeeds) {
    let cls = await prisma.class.findFirst({
      where: { schoolId: school.id, academicYearId: academicYear.id, name: cs.name },
    });
    if (!cls) {
      cls = await prisma.class.create({
        data: {
          schoolId: school.id,
          academicYearId: academicYear.id,
          gradeLevel: cs.gradeLevel,
          name: cs.name,
          roomNumber: cs.room,
          homeroomTeacherId: cs.homeroom,
        },
      });
    }
    classesByName[cs.name] = { id: cls.id, name: cls.name };
  }

  // 6. Danh mục Môn học
  const subjectSeeds = [
    { code: 'TOAN-10', name: 'Toán học', gradeLevel: 10 },
    { code: 'VAN-10', name: 'Ngữ Văn', gradeLevel: 10 },
    { code: 'ANH-10', name: 'Tiếng Anh', gradeLevel: 10 },
    { code: 'LY-10', name: 'Vật Lý', gradeLevel: 10 },
    { code: 'TIN-10', name: 'Tin học', gradeLevel: 10 },
  ];

  const subjectsByCode: Record<string, { id: string; name: string }> = {};
  for (const ss of subjectSeeds) {
    const sub = await prisma.subject.upsert({
      where: {
        schoolId_code_gradeLevel: {
          schoolId: school.id,
          code: ss.code,
          gradeLevel: ss.gradeLevel,
        },
      },
      update: {},
      create: {
        schoolId: school.id,
        name: ss.name,
        code: ss.code,
        gradeLevel: ss.gradeLevel,
      },
    });
    subjectsByCode[ss.code] = { id: sub.id, name: sub.name };
  }

  // 7. Phân công giảng dạy
  const assignmentPairs = [
    { teacherCode: 'GV-TOAN-01', className: '10A1', subjectCode: 'TOAN-10' },
    { teacherCode: 'GV-VAN-02', className: '10A1', subjectCode: 'VAN-10' },
    { teacherCode: 'GV-ANH-03', className: '10A1', subjectCode: 'ANH-10' },
    { teacherCode: 'GV-TOAN-01', className: '10A2', subjectCode: 'TOAN-10' },
    { teacherCode: 'GV-VAN-02', className: '10A2', subjectCode: 'VAN-10' },
  ];

  for (const ap of assignmentPairs) {
    const teacherId = teachersByCode[ap.teacherCode].id;
    const classId = classesByName[ap.className].id;
    const subjectId = subjectsByCode[ap.subjectCode].id;
    await prisma.teacherAssignment.upsert({
      where: { teacherId_classId_subjectId: { teacherId, classId, subjectId } },
      update: {},
      create: { teacherId, classId, subjectId },
    });
  }

  // 8. Học sinh & Phụ huynh (5 học sinh thực tế)
  const studentSeeds = [
    {
      studentPhone: '0900000005',
      studentCode: 'HS2026-001',
      fullName: 'Trần Văn C',
      dob: '2011-05-15',
      gender: 'Nam',
      address: 'Quận Ba Đình, Hà Nội',
      className: '10A1',
      roll: 1,
      parentPhone: '0900000004',
      parentName: 'Trần Văn B',
      parentEmail: 'phuhuynh.tran@gmail.com',
      rel: 'Bố',
    },
    {
      studentPhone: '0900000021',
      studentCode: 'HS2026-002',
      fullName: 'Nguyễn Minh Anh',
      dob: '2011-08-20',
      gender: 'Nữ',
      address: 'Quận Tây Hồ, Hà Nội',
      className: '10A1',
      roll: 2,
      parentPhone: '0900000031',
      parentName: 'Nguyễn Văn Hùng',
      parentEmail: 'hung.nguyen@gmail.com',
      rel: 'Bố',
    },
    {
      studentPhone: '0900000022',
      studentCode: 'HS2026-003',
      fullName: 'Lê Hoàng Bảo',
      dob: '2011-11-03',
      gender: 'Nam',
      address: 'Quận Cầu Giấy, Hà Nội',
      className: '10A1',
      roll: 3,
      parentPhone: '0900000032',
      parentName: 'Phạm Thị Lan',
      parentEmail: 'lan.pham@gmail.com',
      rel: 'Mẹ',
    },
    {
      studentPhone: '0900000023',
      studentCode: 'HS2026-004',
      fullName: 'Phạm Thảo Vy',
      dob: '2011-03-14',
      gender: 'Nữ',
      address: 'Quận Đống Đa, Hà Nội',
      className: '10A2',
      roll: 1,
      parentPhone: '0900000033',
      parentName: 'Lê Thị Hoa',
      parentEmail: 'hoa.le@gmail.com',
      rel: 'Mẹ',
    },
    {
      studentPhone: '0900000024',
      studentCode: 'HS2026-005',
      fullName: 'Đỗ Tuấn Kiệt',
      dob: '2011-09-12',
      gender: 'Nam',
      address: 'Quận Hoàn Kiếm, Hà Nội',
      className: '10A2',
      roll: 2,
      parentPhone: '0900000034',
      parentName: 'Đỗ Minh Hải',
      parentEmail: 'hai.do@gmail.com',
      rel: 'Bố',
    },
  ];

  const studentsByCode: Record<string, { id: string; userId: string; parentUserId: string }> = {};

  for (const st of studentSeeds) {
    const parentUser = await prisma.user.upsert({
      where: { phone: st.parentPhone },
      update: {},
      create: {
        phone: st.parentPhone,
        email: st.parentEmail,
        fullName: st.parentName,
        passwordHash: defaultPassword,
      },
    });
    await prisma.userSchoolRole.upsert({
      where: {
        userId_schoolId_role: {
          userId: parentUser.id,
          schoolId: school.id,
          role: Role.PARENT,
        },
      },
      update: {},
      create: { userId: parentUser.id, schoolId: school.id, role: Role.PARENT },
    });

    const studentUser = await prisma.user.upsert({
      where: { phone: st.studentPhone },
      update: {},
      create: {
        phone: st.studentPhone,
        fullName: st.fullName,
        passwordHash: defaultPassword,
      },
    });
    await prisma.userSchoolRole.upsert({
      where: {
        userId_schoolId_role: {
          userId: studentUser.id,
          schoolId: school.id,
          role: Role.STUDENT,
        },
      },
      update: {},
      create: { userId: studentUser.id, schoolId: school.id, role: Role.STUDENT },
    });

    const student = await prisma.student.upsert({
      where: { schoolId_studentCode: { schoolId: school.id, studentCode: st.studentCode } },
      update: { userId: studentUser.id },
      create: {
        userId: studentUser.id,
        schoolId: school.id,
        studentCode: st.studentCode,
        fullName: st.fullName,
        dateOfBirth: new Date(st.dob),
        gender: st.gender,
        address: st.address,
      },
    });

    await prisma.parentStudentRelation.upsert({
      where: { parentId_studentId: { parentId: parentUser.id, studentId: student.id } },
      update: {},
      create: {
        parentId: parentUser.id,
        studentId: student.id,
        relationship: st.rel,
        isPrimaryContact: true,
      },
    });

    const classId = classesByName[st.className].id;
    await prisma.classStudent.upsert({
      where: { classId_studentId: { classId, studentId: student.id } },
      update: { rollNumber: st.roll },
      create: { classId, studentId: student.id, rollNumber: st.roll },
    });

    studentsByCode[st.studentCode] = {
      id: student.id,
      userId: studentUser.id,
      parentUserId: parentUser.id,
    };
  }

  // 9. Thời khóa biểu mẫu lưu vào School.settings.timetables
  const currentSettings = ((school.settings as Record<string, any>) ?? {}) as Record<string, any>;
  if (!currentSettings.timetables) {
    const cls10A1Id = classesByName['10A1'].id;
    const cls10A2Id = classesByName['10A2'].id;
    await prisma.school.update({
      where: { id: school.id },
      data: {
        settings: {
          ...currentSettings,
          timetables: {
            [cls10A1Id]: [
              { dayOfWeek: 2, period: 1, startTime: '07:15', endTime: '08:00', subjectName: 'Chào cờ & Sinh hoạt đầu tuần', teacherName: 'Nguyễn Văn A', teacherId: teachersByCode['GV-TOAN-01'].id, room: 'Sân trường' },
              { dayOfWeek: 2, period: 2, startTime: '08:05', endTime: '08:50', subjectName: 'Toán học', teacherName: 'Nguyễn Văn A', teacherId: teachersByCode['GV-TOAN-01'].id, room: 'Phòng A201' },
              { dayOfWeek: 2, period: 3, startTime: '09:05', endTime: '09:50', subjectName: 'Ngữ Văn', teacherName: 'Phạm Thu Hà', teacherId: teachersByCode['GV-VAN-02'].id, room: 'Phòng A201' },
              { dayOfWeek: 2, period: 4, startTime: '09:55', endTime: '10:40', subjectName: 'Tiếng Anh', teacherName: 'Lê Mai Anh', teacherId: teachersByCode['GV-ANH-03'].id, room: 'Lab Ngoại ngữ' },
              { dayOfWeek: 3, period: 1, startTime: '07:15', endTime: '08:00', subjectName: 'Toán học', teacherName: 'Nguyễn Văn A', teacherId: teachersByCode['GV-TOAN-01'].id, room: 'Phòng A201' },
              { dayOfWeek: 3, period: 2, startTime: '08:05', endTime: '08:50', subjectName: 'Ngữ Văn', teacherName: 'Phạm Thu Hà', teacherId: teachersByCode['GV-VAN-02'].id, room: 'Phòng A201' },
              { dayOfWeek: 4, period: 1, startTime: '07:15', endTime: '08:00', subjectName: 'Tiếng Anh', teacherName: 'Lê Mai Anh', teacherId: teachersByCode['GV-ANH-03'].id, room: 'Phòng A201' },
              { dayOfWeek: 5, period: 1, startTime: '07:15', endTime: '08:00', subjectName: 'Toán học', teacherName: 'Nguyễn Văn A', teacherId: teachersByCode['GV-TOAN-01'].id, room: 'Phòng A201' },
              { dayOfWeek: 6, period: 4, startTime: '09:55', endTime: '10:40', subjectName: 'Sinh hoạt lớp 10A1', teacherName: 'Nguyễn Văn A', teacherId: teachersByCode['GV-TOAN-01'].id, room: 'Phòng A201' },
            ],
            [cls10A2Id]: [
              { dayOfWeek: 2, period: 1, startTime: '07:15', endTime: '08:00', subjectName: 'Chào cờ đầu tuần', teacherName: 'Phạm Thu Hà', teacherId: teachersByCode['GV-VAN-02'].id, room: 'Sân trường' },
              { dayOfWeek: 2, period: 2, startTime: '08:05', endTime: '08:50', subjectName: 'Ngữ Văn', teacherName: 'Phạm Thu Hà', teacherId: teachersByCode['GV-VAN-02'].id, room: 'Phòng A202' },
              { dayOfWeek: 3, period: 3, startTime: '09:05', endTime: '09:50', subjectName: 'Toán học', teacherName: 'Nguyễn Văn A', teacherId: teachersByCode['GV-TOAN-01'].id, room: 'Phòng A202' },
            ],
          },
        },
      },
    });
  }

  // 10. Điểm số mẫu Học kỳ 1 (nếu chưa có)
  const existingGradesCount = await prisma.gradeEntry.count({ where: { schoolId: school.id } });
  if (existingGradesCount === 0) {
    const gradeSample = [
      { code: 'HS2026-001', sub: 'TOAN-10', scores: { ORAL: 9, MINUTE_15: 9.5, MINUTE_45: 8.5, MID_TERM: 8.5, FINAL_TERM: 9 }, comment: 'Tư duy logic tốt, tích cực phát biểu' },
      { code: 'HS2026-001', sub: 'VAN-10', scores: { ORAL: 8, MINUTE_15: 8, MINUTE_45: 8.5, MID_TERM: 8, FINAL_TERM: 8.5 }, comment: 'Diễn đạt mạch lạc, giàu cảm xúc' },
      { code: 'HS2026-001', sub: 'ANH-10', scores: { ORAL: 9, MINUTE_15: 9, MINUTE_45: 9, MID_TERM: 8.5, FINAL_TERM: 9 }, comment: 'Phát âm chuẩn, tự tin giao tiếp' },
      { code: 'HS2026-002', sub: 'TOAN-10', scores: { ORAL: 8, MINUTE_15: 8.5, MINUTE_45: 8, MID_TERM: 7.5, FINAL_TERM: 8.5 }, comment: 'Tiếp thu nhanh, trình bày sạch sẽ' },
      { code: 'HS2026-003', sub: 'TOAN-10', scores: { ORAL: 7, MINUTE_15: 6.5, MINUTE_45: 7, MID_TERM: 6.5, FINAL_TERM: 7 }, comment: 'Cần rèn thêm phần hình học' },
      { code: 'HS2026-004', sub: 'TOAN-10', scores: { ORAL: 9.5, MINUTE_15: 9, MINUTE_45: 9, MID_TERM: 9, FINAL_TERM: 9.5 }, comment: 'Học lực xuất sắc' },
      { code: 'HS2026-005', sub: 'TOAN-10', scores: { ORAL: 6, MINUTE_15: 5.5, MINUTE_45: 6, MID_TERM: 5.5, FINAL_TERM: 6 }, comment: 'Chú ý làm đầy đủ bài tập về nhà' },
    ];

    for (const g of gradeSample) {
      const studentId = studentsByCode[g.code].id;
      const subjectId = subjectsByCode[g.sub].id;
      for (const [type, val] of Object.entries(g.scores)) {
        await prisma.gradeEntry.create({
          data: {
            schoolId: school.id,
            studentId,
            subjectId,
            semesterId: semester1.id,
            assessmentType: type as AssessmentType,
            score: val,
            comment: g.comment,
            enteredBy: teachersByCode['GV-TOAN-01'].userId,
          },
        });
      }
    }
  }

  // 11. Điểm danh hôm nay & Đơn xin nghỉ mẫu
  const todayUtc = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  const existingAttCount = await prisma.attendanceRecord.count({ where: { schoolId: school.id } });
  if (existingAttCount === 0) {
    await prisma.attendanceRecord.createMany({
      data: [
        {
          schoolId: school.id,
          classId: classesByName['10A1'].id,
          studentId: studentsByCode['HS2026-001'].id,
          date: todayUtc,
          status: AttendanceStatus.PRESENT,
          recordedBy: teachersByCode['GV-TOAN-01'].userId,
        },
        {
          schoolId: school.id,
          classId: classesByName['10A1'].id,
          studentId: studentsByCode['HS2026-002'].id,
          date: todayUtc,
          status: AttendanceStatus.EXCUSED_ABSENCE,
          reason: 'Nghỉ ốm có đơn xin phép của phụ huynh',
          recordedBy: teachersByCode['GV-TOAN-01'].userId,
        },
        {
          schoolId: school.id,
          classId: classesByName['10A1'].id,
          studentId: studentsByCode['HS2026-003'].id,
          date: todayUtc,
          status: AttendanceStatus.PRESENT,
          recordedBy: teachersByCode['GV-TOAN-01'].userId,
        },
      ],
    });
  }

  const existingLeaveCount = await prisma.leaveRequest.count({ where: { schoolId: school.id } });
  if (existingLeaveCount === 0) {
    await prisma.leaveRequest.create({
      data: {
        schoolId: school.id,
        studentId: studentsByCode['HS2026-001'].id,
        fromDate: todayUtc,
        toDate: todayUtc,
        reason: 'Con có lịch tái khám răng định kỳ buổi chiều, gia đình xin phép GVCN.',
        attachments: [],
        status: LeaveStatus.PENDING,
      },
    });
  }

  // 12. Bài tập về nhà & Lịch thi mẫu
  const existingHwCount = await prisma.homework.count({ where: { schoolId: school.id } });
  if (existingHwCount === 0) {
    const hw1 = await prisma.homework.create({
      data: {
        schoolId: school.id,
        classId: classesByName['10A1'].id,
        subjectId: subjectsByCode['TOAN-10'].id,
        title: 'Hoàn thành bộ đề cương Chương III — Hệ thức lượng trong tam giác',
        description: 'Làm bài tập 1–6 trang 68 SGK Toán 10',
        dueDate: new Date('2026-12-20'),
        createdBy: teachersByCode['GV-TOAN-01'].userId,
      },
    });
    await prisma.homework.create({
      data: {
        schoolId: school.id,
        classId: classesByName['10A1'].id,
        subjectId: subjectsByCode['ANH-10'].id,
        title: 'Unit 5 Writing: Viết đoạn văn 150 từ chủ đề AI in Education',
        dueDate: new Date('2026-12-22'),
        createdBy: teachersByCode['GV-ANH-03'].userId,
      },
    });
    const hwDone = await prisma.homework.create({
      data: {
        schoolId: school.id,
        classId: classesByName['10A1'].id,
        subjectId: subjectsByCode['VAN-10'].id,
        title: 'Soạn bài phân tích tác phẩm văn học dân gian Việt Nam',
        dueDate: new Date('2026-12-10'),
        createdBy: teachersByCode['GV-VAN-02'].userId,
      },
    });
    await prisma.homeworkCompletion.create({
      data: {
        schoolId: school.id,
        homeworkId: hwDone.id,
        studentId: studentsByCode['HS2026-001'].id,
      },
    });
    void hw1;
  }

  const existingExamCount = await prisma.examSchedule.count({ where: { schoolId: school.id } });
  if (existingExamCount === 0) {
    await prisma.examSchedule.createMany({
      data: [
        {
          schoolId: school.id,
          gradeLevel: 10,
          subjectId: subjectsByCode['TOAN-10'].id,
          semesterId: semester1.id,
          title: 'Toán học (Cuối Học kỳ 1)',
          examDate: new Date('2026-12-24'),
          timeSlot: '07:30 - 09:00 (90 phút)',
          room: 'Phòng thi 04',
        },
        {
          schoolId: school.id,
          gradeLevel: 10,
          subjectId: subjectsByCode['VAN-10'].id,
          semesterId: semester1.id,
          title: 'Ngữ Văn (Cuối Học kỳ 1)',
          examDate: new Date('2026-12-25'),
          timeSlot: '07:30 - 09:00 (90 phút)',
          room: 'Phòng thi 04',
        },
        {
          schoolId: school.id,
          gradeLevel: 10,
          subjectId: subjectsByCode['ANH-10'].id,
          semesterId: semester1.id,
          title: 'Tiếng Anh (Cuối Học kỳ 1)',
          examDate: new Date('2026-12-26'),
          timeSlot: '07:30 - 08:30 (60 phút)',
          room: 'Phòng thi 04',
        },
      ],
    });
  }

  // 13. Thông báo, Bảng tin & Tin nhắn Chat mẫu
  const existingNotifCount = await prisma.notification.count({ where: { schoolId: school.id } });
  if (existingNotifCount === 0) {
    const allSchoolMeta = JSON.stringify({
      targetScope: 'ALL_SCHOOL',
      priority: 'URGENT',
      readBy: [schoolAdminUser.id],
    });
    const classMeta = JSON.stringify({
      targetScope: 'CLASS',
      targetClassId: classesByName['10A1'].id,
      targetClassName: '10A1',
      priority: 'NORMAL',
      readBy: [teachersByCode['GV-TOAN-01'].userId],
    });
    const feedMeta = JSON.stringify({
      tags: ['Sự kiện', 'Câu lạc bộ'],
      pinned: true,
      likes: [schoolAdminUser.id, teachersByCode['GV-TOAN-01'].userId],
      comments: [
        {
          id: 'seed-cmt-1',
          userId: teachersByCode['GV-TOAN-01'].userId,
          authorName: 'Nguyễn Văn A',
          authorRole: 'TEACHER',
          content: 'Lớp 10A1 đã có 3 nhóm đăng ký đề tài STEM cấp trường!',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    const chatClassMeta = JSON.stringify({
      roomType: 'CLASS',
      classId: classesByName['10A1'].id,
      senderRole: 'TEACHER',
      attachments: [],
      readBy: [teachersByCode['GV-TOAN-01'].userId],
    });

    await prisma.notification.createMany({
      data: [
        {
          schoolId: school.id,
          senderId: schoolAdminUser.id,
          title: 'Lịch họp Phụ huynh sơ kết Học kỳ I năm học 2026–2027',
          content: `Kính mời Quý phụ huynh tham dự buổi họp sơ kết Học kỳ I vào lúc 08:00 Chủ nhật tuần tới tại phòng học từng lớp.\n<!--CLASSO_META:${allSchoolMeta}-->`,
          category: 'EVENT',
        },
        {
          schoolId: school.id,
          senderId: teachersByCode['GV-TOAN-01'].userId,
          title: 'Nhắc lịch ôn tập kiểm tra cuối kỳ môn Toán lớp 10A1',
          content: `Các em học sinh lớp 10A1 hoàn thành đề cương Chương III trước thứ Năm để thầy chữa bài trên lớp.\n<!--CLASSO_META:${classMeta}-->`,
          category: 'ACADEMIC',
        },
        {
          schoolId: school.id,
          senderId: schoolAdminUser.id,
          title: 'Phát động Hội thi Khoa học Kỹ thuật & STEM cấp Trường 2026–2027',
          content: `Nhà trường mở cổng đăng ký đề tài nghiên cứu Khoa học Kỹ thuật & STEM dành cho học sinh toàn trường.\n<!--CLASSO_FEED:${feedMeta}-->`,
          category: 'FEED_POST',
        },
        {
          schoolId: school.id,
          senderId: teachersByCode['GV-TOAN-01'].userId,
          title: `class:${classesByName['10A1'].id}`,
          content: `Chào Quý phụ huynh và các em lớp 10A1! Mọi thông tin học tập của lớp thầy sẽ cập nhật trực tiếp tại nhóm lớp nhé.\n<!--CLASSO_CHAT:${chatClassMeta}-->`,
          category: 'CHAT_MESSAGE',
        },
      ],
    });
  }

  console.log('🎉 Comprehensive seed completed successfully!');
  console.log('--------------------------------------------------');
  console.log('DANH SÁCH TÀI KHOẢN THẬT TRONG DB (Mật khẩu: Password@123):');
  console.log('1. BGH / School Admin : 0900000002 (Thầy Lê Hoàng Nam)');
  console.log('2. GVCN Lớp 10A1      : 0900000003 (Thầy Nguyễn Văn A - Toán)');
  console.log('3. GVCN Lớp 10A2      : 0900000010 (Cô Phạm Thu Hà - Ngữ Văn)');
  console.log('4. Phụ huynh (Trần B) : 0900000004 (con Trần Văn C - 10A1)');
  console.log('5. Học sinh (Trần C)  : 0900000005 (Lớp 10A1)');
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
