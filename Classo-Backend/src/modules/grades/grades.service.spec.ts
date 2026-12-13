import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { AssessmentType, Role } from '@prisma/client';
import { computeSubjectAverage, GradesService } from './grades.service';

describe('GradesService', () => {
  const teacherUser: any = {
    userId: 'teacher-1',
    schoolId: 'school-1',
    role: Role.TEACHER,
    phone: '0900000003',
    fullName: 'Nguyễn Văn A',
  };

  it('computes weighted subject average and academic rank accurately', () => {
    const res = computeSubjectAverage({
      ORAL: 9,
      MINUTE_15: 8,
      MINUTE_45: 8.5,
      MID_TERM: 8,
      FINAL_TERM: 9,
    });
    // (9*1 + 8*1 + 8.5*2 + 8*2 + 9*3) / (1+1+2+2+3) = 77 / 9 = 8.6
    expect(res.average).toBe(8.6);
    expect(res.rank).toBe('Giỏi');
  });

  it('blocks subject teacher from accessing unassigned class/subject', async () => {
    const prisma: any = {
      class: { findFirst: jest.fn().mockResolvedValue({ id: 'cls-1', name: '10A1' }) },
      subject: { findFirst: jest.fn().mockResolvedValue({ id: 'sub-1', name: 'Ngữ Văn' }) },
      semester: { findFirst: jest.fn().mockResolvedValue({ id: 'sem-1', name: 'Học kỳ 1' }) },
      school: { findUnique: jest.fn().mockResolvedValue({ settings: {} }) },
      teacherAssignment: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const service = new GradesService(prisma, { log: jest.fn() } as any);

    await expect(
      service.getGradeSheet(teacherUser, 'cls-1', 'sub-1', 'sem-1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks grade updates when semester is locked by BGH', async () => {
    const prisma: any = {
      class: { findFirst: jest.fn().mockResolvedValue({ id: 'cls-1', name: '10A1' }) },
      subject: { findFirst: jest.fn().mockResolvedValue({ id: 'sub-1', name: 'Toán' }) },
      semester: { findFirst: jest.fn().mockResolvedValue({ id: 'sem-1', name: 'Học kỳ 1' }) },
      school: { findUnique: jest.fn().mockResolvedValue({ settings: { lockedSemesters: ['sem-1'] } }) },
      teacherAssignment: { findFirst: jest.fn().mockResolvedValue({ id: 'assign-1' }) },
    };
    const service = new GradesService(prisma, { log: jest.fn() } as any);

    await expect(
      service.bulkUpsertGrades(teacherUser, {
        classId: 'cls-1',
        subjectId: 'sub-1',
        semesterId: 'sem-1',
        entries: [
          { studentId: 'stu-1', assessmentType: AssessmentType.MID_TERM, score: 9 },
        ],
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('records UPDATE_GRADE audit log when changing an existing score', async () => {
    const auditLog = jest.fn().mockResolvedValue({});
    const gradeUpdate = jest.fn().mockResolvedValue({});

    const prisma: any = {
      class: { findFirst: jest.fn().mockResolvedValue({ id: 'cls-1', name: '10A1' }) },
      subject: { findFirst: jest.fn().mockResolvedValue({ id: 'sub-1', name: 'Toán' }) },
      semester: { findFirst: jest.fn().mockResolvedValue({ id: 'sem-1', name: 'Học kỳ 1' }) },
      school: { findUnique: jest.fn().mockResolvedValue({ settings: {} }) },
      teacherAssignment: { findFirst: jest.fn().mockResolvedValue({ id: 'assign-1' }) },
      classStudent: { findMany: jest.fn().mockResolvedValue([{ studentId: 'stu-1' }]) },
      gradeEntry: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'entry-1',
            studentId: 'stu-1',
            assessmentType: AssessmentType.MID_TERM,
            score: 7.5,
            comment: 'Khá',
          },
        ]),
      },
      $transaction: jest.fn(async (cb) =>
        cb({
          gradeEntry: { update: gradeUpdate, create: jest.fn() },
        }),
      ),
    };

    const service = new GradesService(prisma, { log: auditLog } as any);
    const out = await service.bulkUpsertGrades(
      teacherUser,
      {
        classId: 'cls-1',
        subjectId: 'sub-1',
        semesterId: 'sem-1',
        entries: [
          {
            studentId: 'stu-1',
            assessmentType: AssessmentType.MID_TERM,
            score: 8.5,
            reason: 'Cộng điểm khuyến khích',
          },
        ],
      },
      '127.0.0.1',
    );

    expect(out.auditedChanges).toBe(1);
    expect(gradeUpdate).toHaveBeenCalled();
    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE_GRADE',
        entityName: 'GradeEntry',
        entityId: 'entry-1',
        newValue: expect.objectContaining({ score: 8.5, reason: 'Cộng điểm khuyến khích' }),
      }),
    );
  });

  it('requires a reason when modifying an existing saved score', async () => {
    const prisma: any = {
      class: { findFirst: jest.fn().mockResolvedValue({ id: 'cls-1', name: '10A1' }) },
      subject: { findFirst: jest.fn().mockResolvedValue({ id: 'sub-1', name: 'Toán' }) },
      semester: { findFirst: jest.fn().mockResolvedValue({ id: 'sem-1', name: 'Học kỳ 1' }) },
      school: { findUnique: jest.fn().mockResolvedValue({ settings: {} }) },
      teacherAssignment: { findFirst: jest.fn().mockResolvedValue({ id: 'assign-1' }) },
      classStudent: { findMany: jest.fn().mockResolvedValue([{ studentId: 'stu-1' }]) },
      gradeEntry: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'entry-1',
            studentId: 'stu-1',
            assessmentType: AssessmentType.MID_TERM,
            score: 7.5,
            comment: '',
          },
        ]),
      },
    };
    const service = new GradesService(prisma, { log: jest.fn() } as any);

    await expect(
      service.bulkUpsertGrades(teacherUser, {
        classId: 'cls-1',
        subjectId: 'sub-1',
        semesterId: 'sem-1',
        entries: [{ studentId: 'stu-1', assessmentType: AssessmentType.MID_TERM, score: 9.0 }],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('locks a semester gradebook and writes LOCK_GRADEBOOK audit log', async () => {
    const auditLog = jest.fn().mockResolvedValue({});
    const schoolUpdate = jest.fn().mockResolvedValue({});
    const prisma: any = {
      semester: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'sem-1',
          name: 'Học kỳ 1',
          academicYear: { name: '2026-2027' },
        }),
      },
      school: {
        findUnique: jest.fn().mockResolvedValue({ settings: { lockedSemesters: [] } }),
        update: schoolUpdate,
      },
    };

    const adminUser: any = { userId: 'admin-1', schoolId: 'school-1', role: Role.SCHOOL_ADMIN };
    const service = new GradesService(prisma, { log: auditLog } as any);

    const out = await service.toggleSemesterLock(
      adminUser,
      'sem-1',
      { locked: true, note: 'Chốt sổ điểm HK1' },
      '127.0.0.1',
    );

    expect(out.locked).toBe(true);
    expect(out.lockedSemesters).toContain('sem-1');
    expect(schoolUpdate).toHaveBeenCalled();
    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'LOCK_GRADEBOOK', entityId: 'sem-1' }),
    );
  });
});
