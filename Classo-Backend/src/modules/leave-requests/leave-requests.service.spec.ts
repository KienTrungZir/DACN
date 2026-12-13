import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { AttendanceStatus, LeaveStatus, Role } from '@prisma/client';
import { LeaveRequestsService } from './leave-requests.service';

describe('LeaveRequestsService', () => {
  const parentUser: any = {
    userId: 'parent-1',
    schoolId: 'school-1',
    role: Role.PARENT,
    phone: '0900000004',
    fullName: 'Trần Văn B',
  };

  const teacherUser: any = {
    userId: 'teacher-1',
    schoolId: 'school-1',
    role: Role.TEACHER,
    phone: '0900000003',
    fullName: 'Nguyễn Văn A',
  };

  it('blocks parent from submitting leave request for unrelated student', async () => {
    const prisma: any = {
      parentStudentRelation: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const service = new LeaveRequestsService(
      prisma,
      { log: jest.fn() } as any,
      { emitToUser: jest.fn() } as any,
    );

    await expect(
      service.submit(parentUser, {
        studentId: 'other-stu',
        fromDate: '2026-12-03',
        toDate: '2026-12-03',
        reason: 'Nghỉ ốm',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('submits leave request and notifies homeroom teacher realtime', async () => {
    const emitToUser = jest.fn();
    const prisma: any = {
      parentStudentRelation: {
        findFirst: jest.fn().mockResolvedValue({
          student: {
            fullName: 'Trần Văn C',
            classes: [{ class: { name: '10A1', homeroomTeacher: { userId: 'teacher-1' } } }],
          },
        }),
      },
      leaveRequest: {
        create: jest.fn().mockResolvedValue({
          id: 'leave-1',
          reason: 'Sốt nhẹ',
          status: LeaveStatus.PENDING,
        }),
      },
    };
    const service = new LeaveRequestsService(prisma, { log: jest.fn() } as any, { emitToUser } as any);

    const res = await service.submit(parentUser, {
      studentId: 'stu-1',
      fromDate: '2026-12-03',
      toDate: '2026-12-03',
      reason: 'Sốt nhẹ',
    });

    expect(res.id).toBe('leave-1');
    expect(emitToUser).toHaveBeenCalledWith(
      'teacher-1',
      'leave:submitted',
      expect.objectContaining({ studentName: 'Trần Văn C', className: '10A1' }),
    );
  });

  it('requires reviewNote when rejecting a leave request', async () => {
    const prisma: any = {
      leaveRequest: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'leave-1',
          status: LeaveStatus.PENDING,
          fromDate: new Date('2026-12-03T00:00:00.000Z'),
          toDate: new Date('2026-12-03T00:00:00.000Z'),
          student: {
            fullName: 'Trần Văn C',
            classes: [{ classId: 'cls-1', class: { homeroomTeacher: { userId: 'teacher-1' } } }],
            parents: [],
          },
        }),
      },
    };
    const service = new LeaveRequestsService(prisma, { log: jest.fn() } as any, { emitToUser: jest.fn() } as any);

    await expect(
      service.review(teacherUser, 'leave-1', { status: 'REJECTED', reviewNote: '' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('approves 2-day leave request, syncs 2 EXCUSED_ABSENCE attendance records, and logs audit trail', async () => {
    const attendanceUpsert = jest.fn().mockResolvedValue({});
    const leaveUpdate = jest.fn().mockResolvedValue({ id: 'leave-1', status: LeaveStatus.APPROVED });
    const auditLog = jest.fn().mockResolvedValue({});
    const emitToUser = jest.fn();

    const prisma: any = {
      leaveRequest: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'leave-1',
          studentId: 'stu-1',
          status: LeaveStatus.PENDING,
          reason: 'Khám răng',
          fromDate: new Date('2026-12-03T00:00:00.000Z'),
          toDate: new Date('2026-12-04T00:00:00.000Z'),
          student: {
            fullName: 'Trần Văn C',
            classes: [{ classId: 'cls-10a1', class: { homeroomTeacher: { userId: 'teacher-1' } } }],
            parents: [{ parentId: 'parent-1' }],
          },
        }),
      },
      notification: { create: jest.fn().mockResolvedValue({}) },
      $transaction: jest.fn(async (cb) =>
        cb({
          leaveRequest: { update: leaveUpdate },
          attendanceRecord: { upsert: attendanceUpsert },
        }),
      ),
    };

    const service = new LeaveRequestsService(prisma, { log: auditLog } as any, { emitToUser } as any);

    const out = await service.review(
      teacherUser,
      'leave-1',
      { status: 'APPROVED', reviewNote: 'Đồng ý cho nghỉ' },
      '127.0.0.1',
    );

    expect(out.syncedAttendanceDays).toBe(2);
    expect(attendanceUpsert).toHaveBeenCalledTimes(2);
    expect(attendanceUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ status: AttendanceStatus.EXCUSED_ABSENCE }),
      }),
    );
    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'APPROVE_LEAVE',
        entityName: 'LeaveRequest',
        entityId: 'leave-1',
      }),
    );
    expect(emitToUser).toHaveBeenCalledWith(
      'parent-1',
      'leave:reviewed',
      expect.objectContaining({ status: 'APPROVED', syncedAttendanceDays: 2 }),
    );
  });
});
