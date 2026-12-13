import { PrismaClient, Role, SchoolStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Classo database seed...');

  const defaultPassword = await argon2.hash('Password@123');

  // 1. Tạo Trường học mẫu (Tenant)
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
      },
    },
  });
  console.log(`✅ School created: ${school.name} (ID: ${school.id})`);

  // 2. Tạo Niên khóa & Học kỳ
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

  // 3. Tạo Super Admin & School Admin
  const schoolAdminUser = await prisma.user.upsert({
    where: { phone: '0900000002' },
    update: {},
    create: {
      phone: '0900000002',
      email: 'hieutruong@chuvanan.edu.vn',
      fullName: 'Thầy Lê Hoàng Nam (BGH)',
      passwordHash: defaultPassword,
    },
  });

  await prisma.userSchoolRole.create({
    data: {
      userId: schoolAdminUser.id,
      schoolId: school.id,
      role: Role.SCHOOL_ADMIN,
    },
  });

  // 4. Tạo Giáo viên Chủ nhiệm (Thầy Nguyễn Văn A - Dạy Toán)
  const teacherUser = await prisma.user.upsert({
    where: { phone: '0900000003' },
    update: {},
    create: {
      phone: '0900000003',
      email: 'nguyenvana@chuvanan.edu.vn',
      fullName: 'Nguyễn Văn A',
      passwordHash: defaultPassword,
    },
  });

  await prisma.userSchoolRole.create({
    data: {
      userId: teacherUser.id,
      schoolId: school.id,
      role: Role.TEACHER,
    },
  });

  const teacher = await prisma.teacher.create({
    data: {
      userId: teacherUser.id,
      schoolId: school.id,
      teacherCode: 'GV-TOAN-01',
      specialtySubject: 'Toán học',
      qualification: 'Thạc sĩ Sư phạm Toán',
    },
  });

  // 5. Tạo Lớp học 10A1 và gán GVCN
  const class10A1 = await prisma.class.create({
    data: {
      schoolId: school.id,
      academicYearId: academicYear.id,
      gradeLevel: 10,
      name: '10A1',
      roomNumber: 'Phòng A201',
      homeroomTeacherId: teacher.id,
    },
  });

  // 6. Tạo Môn học Toán & Phân công giảng dạy
  const mathSubject = await prisma.subject.create({
    data: {
      schoolId: school.id,
      name: 'Toán học',
      code: 'TOAN-10',
      gradeLevel: 10,
    },
  });

  await prisma.teacherAssignment.create({
    data: {
      teacherId: teacher.id,
      classId: class10A1.id,
      subjectId: mathSubject.id,
    },
  });

  // 7. Tạo Học sinh và Phụ huynh
  const parentUser = await prisma.user.upsert({
    where: { phone: '0900000004' },
    update: {},
    create: {
      phone: '0900000004',
      email: 'phuhuynh.tran@gmail.com',
      fullName: 'Trần Văn B (Phụ huynh)',
      passwordHash: defaultPassword,
    },
  });

  await prisma.userSchoolRole.create({
    data: {
      userId: parentUser.id,
      schoolId: school.id,
      role: Role.PARENT,
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { phone: '0900000005' },
    update: {},
    create: {
      phone: '0900000005',
      fullName: 'Trần Văn C',
      passwordHash: defaultPassword,
    },
  });

  await prisma.userSchoolRole.create({
    data: {
      userId: studentUser.id,
      schoolId: school.id,
      role: Role.STUDENT,
    },
  });

  const student = await prisma.student.create({
    data: {
      userId: studentUser.id,
      schoolId: school.id,
      studentCode: 'HS2026-001',
      fullName: 'Trần Văn C',
      dateOfBirth: new Date('2011-05-15'),
      gender: 'Nam',
      address: 'Quận Ba Đình, Hà Nội',
    },
  });

  await prisma.parentStudentRelation.create({
    data: {
      parentId: parentUser.id,
      studentId: student.id,
      relationship: 'Bố',
      isPrimaryContact: true,
    },
  });

  await prisma.classStudent.create({
    data: {
      classId: class10A1.id,
      studentId: student.id,
      rollNumber: 1,
    },
  });

  console.log('🎉 Seed completed successfully!');
  console.log('--------------------------------------------------');
  console.log('DANH SÁCH TÀI KHOẢN MẪU ĐỂ TEST (Mật khẩu: Password@123):');
  console.log('1. BGH / School Admin : SĐT: 0900000002');
  console.log('2. GVCN (Nguyễn Văn A): SĐT: 0900000003');
  console.log('3. Phụ huynh (Trần B) : SĐT: 0900000004');
  console.log('4. Học sinh (Trần C)  : SĐT: 0900000005');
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
