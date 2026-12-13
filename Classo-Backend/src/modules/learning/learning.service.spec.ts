import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { LearningService } from './learning.service';

describe('LearningService', () => {
  let service: LearningService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      student: { findFirst: jest.fn() },
      parentStudentRelation: { findMany: jest.fn() },
      teacher: { findFirst: jest.fn() },
      class: { findFirst: jest.fn() },
      subject: { findFirst: jest.fn() },
      homework: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
      homeworkCompletion: {
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
      examSchedule: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
    };
    service = new LearningService(prismaMock);
  });

  it('lists homeworks scoped to the enrolled class of a STUDENT with completion state', async () => {
    prismaMock.student.findFirst.mockResolvedValue({
      id: 'stu-1',
      classes: [{ class: { id: 'cls-10a1', gradeLevel: 10 } }],
    });
    prismaMock.homework.findMany.mockResolvedValue([
      {
        id: 'hw-1',
        title: 'Đề cương Chương III Toán',
        description: 'Bài 1-5',
        dueDate: new Date('2026-12-18T00:00:00.000Z'),
        class: { id: 'cls-10a1', name: '10A1', gradeLevel: 10 },
        subject: { id: 'sub-math', name: 'Toán học', code: 'TOAN-10' },
        creator: { id: 't-1', fullName: 'GV Nguyễn Văn A' },
        completions: [{ id: 'cmp-1', completedAt: new Date() }],
        createdAt: new Date(),
      },
    ]);

    const items = await service.listHomeworks({
      userId: 'u-stu-1',
      schoolId: 'school-1',
      role: Role.STUDENT,
    });

    expect(items).toHaveLength(1);
    expect(items[0].done).toBe(true);
    expect(prismaMock.homework.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { schoolId: 'school-1', classId: { in: ['cls-10a1'] } },
      }),
    );
  });

  it('toggles homework completion in database for a STUDENT and blocks TEACHER', async () => {
    prismaMock.homework.findFirst.mockResolvedValue({ id: 'hw-1', schoolId: 'school-1' });
    prismaMock.student.findFirst.mockResolvedValue({
      id: 'stu-1',
      classes: [{ class: { id: 'cls-10a1', gradeLevel: 10 } }],
    });
    prismaMock.homeworkCompletion.findUnique.mockResolvedValue(null);
    prismaMock.homeworkCompletion.create.mockResolvedValue({ id: 'cmp-1' });

    const toggled = await service.toggleHomeworkCompletion(
      { userId: 'u-stu-1', schoolId: 'school-1', role: Role.STUDENT },
      'hw-1',
    );

    expect(toggled).toEqual({ homeworkId: 'hw-1', done: true });
    expect(prismaMock.homeworkCompletion.create).toHaveBeenCalledWith({
      data: { schoolId: 'school-1', homeworkId: 'hw-1', studentId: 'stu-1' },
    });

    prismaMock.teacher.findFirst.mockResolvedValue({
      id: 't-1',
      homeroomClasses: [],
      assignments: [],
    });
    await expect(
      service.toggleHomeworkCompletion(
        { userId: 'u-teacher-1', schoolId: 'school-1', role: Role.TEACHER },
        'hw-1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('lists exam schedules scoped to STUDENT class and grade level', async () => {
    prismaMock.student.findFirst.mockResolvedValue({
      id: 'stu-1',
      classes: [{ class: { id: 'cls-10a1', gradeLevel: 10 } }],
    });
    prismaMock.examSchedule.findMany.mockResolvedValue([
      {
        id: 'ex-1',
        title: 'Toán học (Cuối HK1)',
        examDate: new Date('2026-12-18T00:00:00.000Z'),
        timeSlot: '07:30 (90 phút)',
        room: 'Phòng thi 04',
      },
    ]);

    const exams = await service.listExams({
      userId: 'u-stu-1',
      schoolId: 'school-1',
      role: Role.STUDENT,
    });

    expect(exams).toHaveLength(1);
    expect(exams[0].title).toBe('Toán học (Cuối HK1)');
  });
});
