import { BadRequestException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { TimetableService } from './timetable.service';

describe('TimetableService', () => {
  let service: TimetableService;
  let prismaMock: any;
  let auditMock: any;

  beforeEach(() => {
    prismaMock = {
      class: { findFirst: jest.fn(), findMany: jest.fn() },
      school: { findUnique: jest.fn(), update: jest.fn() },
      teacher: { findFirst: jest.fn() },
      student: { findFirst: jest.fn() },
      parentStudentRelation: { findMany: jest.fn() },
      classStudent: { findMany: jest.fn() },
    };
    auditMock = { log: jest.fn().mockResolvedValue(undefined) };
    service = new TimetableService(prismaMock, auditMock);
  });

  it('rejects duplicate (dayOfWeek, period) slots when saving timetable', async () => {
    prismaMock.class.findFirst.mockResolvedValue({ id: 'cls-1', name: '10A1' });

    await expect(
      service.saveClassTimetable(
        { userId: 'admin-1', schoolId: 'school-1' },
        'cls-1',
        {
          slots: [
            {
              dayOfWeek: 2,
              period: 1,
              startTime: '07:15',
              endTime: '08:00',
              subjectName: 'Toán',
              teacherName: 'GV A',
              room: 'P201',
            },
            {
              dayOfWeek: 2,
              period: 1,
              startTime: '07:15',
              endTime: '08:00',
              subjectName: 'Văn',
              teacherName: 'GV B',
              room: 'P201',
            },
          ],
        },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('saves valid class timetable in School.settings.timetables and writes AuditLog', async () => {
    prismaMock.class.findFirst.mockResolvedValue({ id: 'cls-1', name: '10A1' });
    prismaMock.school.findUnique.mockResolvedValue({ settings: { lockedSemesters: [] } });
    prismaMock.school.update.mockResolvedValue({});

    const res = await service.saveClassTimetable(
      { userId: 'admin-1', schoolId: 'school-1' },
      'cls-1',
      {
        slots: [
          {
            dayOfWeek: 2,
            period: 2,
            startTime: '08:05',
            endTime: '08:50',
            subjectName: 'Toán',
            teacherName: 'GV A',
            room: 'P201',
          },
          {
            dayOfWeek: 2,
            period: 1,
            startTime: '07:15',
            endTime: '08:00',
            subjectName: 'Chào cờ',
            teacherName: 'GV A',
            room: 'Sân trường',
          },
        ],
      },
    );

    expect(res.slots[0].period).toBe(1);
    expect(res.slots[1].period).toBe(2);
    expect(prismaMock.school.update).toHaveBeenCalledTimes(1);
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'UPDATE_TIMETABLE', entityId: 'cls-1' }),
    );
  });

  it('resolves personal teaching schedule across classes for TEACHER', async () => {
    prismaMock.school.findUnique.mockResolvedValue({
      settings: {
        timetables: {
          'cls-1': [
            {
              dayOfWeek: 2,
              period: 2,
              startTime: '08:05',
              endTime: '08:50',
              subjectName: 'Toán',
              teacherId: 't-1',
              teacherName: 'Thầy Nguyễn Văn A',
              room: 'P201',
            },
            {
              dayOfWeek: 2,
              period: 3,
              startTime: '09:05',
              endTime: '09:50',
              subjectName: 'Văn',
              teacherId: 't-2',
              teacherName: 'Cô Phạm Thu Hà',
              room: 'P201',
            },
          ],
        },
      },
    });
    prismaMock.teacher.findFirst.mockResolvedValue({
      id: 't-1',
      user: { fullName: 'Nguyễn Văn A' },
    });
    prismaMock.class.findMany.mockResolvedValue([{ id: 'cls-1', name: '10A1' }]);

    const res = await service.getMySchedule({
      userId: 'u-t1',
      schoolId: 'school-1',
      role: Role.TEACHER,
    });

    expect(res.slots).toHaveLength(1);
    expect(res.slots[0].className).toBe('10A1');
    expect(res.slots[0].subjectName).toBe('Toán');
  });
});
