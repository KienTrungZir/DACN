import { ForbiddenException } from '@nestjs/common';
import { AttendanceStatus, Role } from '@prisma/client';
import { AttendanceService } from './attendance.service';

describe('AttendanceService', () => {
  const teacherUser: any = {
    userId: 'user-teacher-1',
    schoolId: 'school-1',
    role: Role.TEACHER,
    phone: '0900000003',
    fullName: 'Nguyễn Văn A',
  };

  const parentUser: any = {
    userId: 'user-parent-1',
    schoolId: 'school-1',
    role: Role.PARENT,
    phone: '0900000004',
    fullName: 'Trần Văn B',
  };

  it('denies teacher access to unassigned class (ABAC isolation)', async () => {
    const prisma: any = {
      class: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'cls-10a2',
          name: '10A2',
          gradeLevel: 10,
          homeroomTeacher: { userId: 'other-teacher' },
          assignments: [],
        }),
      },
    };
    const service = new AttendanceService(prisma, { emitToUser: jest.fn() } as any, { add: jest.fn() } as any);

    await expect(service.getClassAttendance(teacherUser, 'cls-10a2', '2026-12-02')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('merges approved leave request into default class attendance status', async () => {
    const prisma: any = {
      class: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'cls-10a1',
          name: '10A1',
          gradeLevel: 10,
          homeroomTeacher: { userId: 'user-teacher-1' },
          assignments: [],
        }),
      },
      classStudent: {
        findMany: jest.fn().mockResolvedValue([
          {
            studentId: 'stu-1',
            rollNumber: 1,
            student: { studentCode: 'HS01', fullName: 'Trần Văn C', parents: [] },
          },
          {
            studentId: 'stu-2',
            rollNumber: 2,
            student: { studentCode: 'HS02', fullName: 'Lê Minh Anh', parents: [] },
          },
        ]),
      },
      attendanceRecord: { findMany: jest.fn().mockResolvedValue([]) },
      leaveRequest: {
        findMany: jest.fn().mockResolvedValue([{ studentId: 'stu-2', reason: 'Sốt xuất huyết' }]),
      },
    };
    const service = new AttendanceService(prisma, { emitToUser: jest.fn() } as any, { add: jest.fn() } as any);

    const res = await service.getClassAttendance(teacherUser, 'cls-10a1', '2026-12-02');
    expect(res.summary.total).toBe(2);
    expect(res.summary.present).toBe(1);
    expect(res.summary.excused).toBe(1);
    expect(res.students[1].hasApprovedLeave).toBe(true);
    expect(res.students[1].status).toBe(AttendanceStatus.EXCUSED_ABSENCE);
  });

  it('submits bulk attendance and emits realtime WebSocket alert to parent of absent student', async () => {
    const emitToUser = jest.fn();
    const queueAdd = jest.fn().mockResolvedValue({ id: 'job-1' });
    const prisma: any = {
      class: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'cls-10a1',
          name: '10A1',
          gradeLevel: 10,
          homeroomTeacher: { userId: 'user-teacher-1' },
          assignments: [],
        }),
      },
      classStudent: {
        findMany: jest.fn().mockResolvedValue([
          {
            studentId: 'stu-1',
            student: { fullName: 'Trần Văn C', parents: [{ parentId: 'user-parent-1' }] },
          },
        ]),
      },
      attendanceRecord: { upsert: jest.fn().mockReturnValue({ id: 'att-1' }) },
      $transaction: jest.fn().mockResolvedValue([{ id: 'att-1' }]),
    };

    const service = new AttendanceService(
      prisma,
      { emitToUser } as any,
      { add: queueAdd } as any,
    );

    const out = await service.submitBulkAttendance(teacherUser, 'cls-10a1', {
      date: '2026-12-02',
      records: [{ studentId: 'stu-1', status: AttendanceStatus.UNEXCUSED_ABSENCE }],
    });

    expect(out.savedCount).toBe(1);
    expect(out.alertedParentsCount).toBe(1);
    expect(emitToUser).toHaveBeenCalledWith(
      'user-parent-1',
      'attendance:alert',
      expect.objectContaining({
        studentName: 'Trần Văn C',
        status: AttendanceStatus.UNEXCUSED_ABSENCE,
      }),
    );
    expect(queueAdd).toHaveBeenCalled();
  });

  it('returns parent child attendance scoped to parentId and schoolId', async () => {
    const prisma: any = {
      parentStudentRelation: {
        findMany: jest.fn().mockResolvedValue([
          {
            relationship: 'Bố',
            student: {
              id: 'stu-1',
              studentCode: 'HS2026-001',
              fullName: 'Trần Văn C',
              classes: [{ class: { name: '10A1', homeroomTeacher: { user: { fullName: 'Nguyễn Văn A', phone: '0900000003' } } } }],
              attendances: [
                {
                  id: 'att-1',
                  date: new Date('2026-12-02T00:00:00.000Z'),
                  status: AttendanceStatus.PRESENT,
                  reason: null,
                  createdAt: new Date(),
                  recorder: { fullName: 'Nguyễn Văn A' },
                },
              ],
            },
          },
        ]),
      },
    };
    const service = new AttendanceService(prisma, { emitToUser: jest.fn() } as any, { add: jest.fn() } as any);

    const children = await service.getMyChildrenAttendance(parentUser, '2026-12-02');
    expect(children).toHaveLength(1);
    expect(children[0].today?.status).toBe(AttendanceStatus.PRESENT);
    expect(children[0].className).toBe('10A1');
  });
});
