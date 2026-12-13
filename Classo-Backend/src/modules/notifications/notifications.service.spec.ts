import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import {
  NotificationCategory,
  NotificationPriority,
  NotificationTargetScope,
} from './dto/create-notification.dto';
import {
  encodeNotificationContent,
  NotificationsService,
} from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prismaMock: any;
  let auditMock: any;
  let realtimeMock: any;
  let queueMock: any;

  beforeEach(() => {
    prismaMock = {
      class: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
      },
      user: {
        findFirst: jest.fn(),
      },
      teacher: {
        findFirst: jest.fn(),
      },
      teacherAssignment: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
      },
      student: {
        findFirst: jest.fn(),
      },
      parentStudentRelation: {
        findMany: jest.fn(),
      },
      classStudent: {
        findMany: jest.fn(),
      },
      notification: {
        create: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
    };
    auditMock = {
      log: jest.fn().mockResolvedValue(undefined),
    };
    realtimeMock = {
      emitToSchool: jest.fn(),
      emitToClass: jest.fn(),
      emitToUser: jest.fn(),
    };
    queueMock = {
      add: jest.fn().mockResolvedValue({ id: 'job-1' }),
    };

    service = new NotificationsService(
      prismaMock,
      auditMock,
      realtimeMock,
      queueMock,
    );
  });

  it('allows SCHOOL_ADMIN to send ALL_SCHOOL notification, queues BullMQ job, and writes AuditLog', async () => {
    const now = new Date('2026-12-07T08:00:00.000Z');
    prismaMock.notification.create.mockImplementation(async ({ data }: any) => ({
      id: 'notif-1',
      ...data,
      createdAt: now,
      sender: { id: 'admin-1', fullName: 'Hiệu trưởng Nguyễn Minh', role: Role.SCHOOL_ADMIN },
    }));

    const result = await service.create(
      { userId: 'admin-1', schoolId: 'school-1', role: Role.SCHOOL_ADMIN },
      {
        title: 'Lịch nghỉ Tết Dương lịch 2027',
        content: 'Toàn trường nghỉ lễ từ 01/01/2027.',
        category: NotificationCategory.EVENT,
        priority: NotificationPriority.NORMAL,
        targetScope: NotificationTargetScope.ALL_SCHOOL,
      },
      '127.0.0.1',
    );

    expect(result.id).toBe('notif-1');
    expect(result.targetScope).toBe(NotificationTargetScope.ALL_SCHOOL);
    expect(result.content).toBe('Toàn trường nghỉ lễ từ 01/01/2027.');
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({
        schoolId: 'school-1',
        userId: 'admin-1',
        action: 'SEND_NOTIFICATION',
      }),
    );
    expect(queueMock.add).toHaveBeenCalledWith(
      'dispatch',
      expect.objectContaining({
        notificationId: 'notif-1',
        schoolId: 'school-1',
      }),
      expect.any(Object),
    );
  });

  it('blocks TEACHER from broadcasting ALL_SCHOOL or GRADE notifications', async () => {
    await expect(
      service.create(
        { userId: 'teacher-u1', schoolId: 'school-1', role: Role.TEACHER },
        {
          title: 'Thông báo toàn trường',
          content: 'Nội dung test',
          targetScope: NotificationTargetScope.ALL_SCHOOL,
        },
      ),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.create(
        { userId: 'teacher-u1', schoolId: 'school-1', role: Role.TEACHER },
        {
          title: 'Thông báo khối 10',
          content: 'Nội dung test',
          targetScope: NotificationTargetScope.GRADE,
          targetGrade: 10,
        },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows homeroom TEACHER to send CLASS notification to their own class', async () => {
    prismaMock.class.findFirst.mockResolvedValue({
      id: 'class-10a1',
      name: '10A1',
      homeroomTeacherId: 'teacher-rec-1',
    });
    prismaMock.teacher.findFirst.mockResolvedValue({ id: 'teacher-rec-1' });
    prismaMock.notification.create.mockImplementation(async ({ data }: any) => ({
      id: 'notif-2',
      ...data,
      createdAt: new Date('2026-12-07T08:15:00.000Z'),
      sender: { id: 'teacher-u1', fullName: 'GV Nguyễn Văn A', role: Role.TEACHER },
    }));

    const result = await service.create(
      { userId: 'teacher-u1', schoolId: 'school-1', role: Role.TEACHER },
      {
        title: 'Nhắc lịch họp lớp 10A1',
        content: 'Phụ huynh mang theo sổ liên lạc.',
        category: NotificationCategory.ACADEMIC,
        targetScope: NotificationTargetScope.CLASS,
        targetClassId: 'class-10a1',
      },
    );

    expect(result.targetScope).toBe(NotificationTargetScope.CLASS);
    expect(result.targetClassName).toBe('10A1');
    expect(queueMock.add).toHaveBeenCalledTimes(1);
  });

  it('filters PARENT inbox strictly to ALL_SCHOOL, child grade/class, or direct USER notifications', async () => {
    prismaMock.parentStudentRelation.findMany.mockResolvedValue([{ studentId: 'stu-1' }]);
    prismaMock.classStudent.findMany.mockResolvedValue([
      { class: { id: 'class-10a1', gradeLevel: 10 } },
    ]);

    const now = new Date('2026-12-07T08:30:00.000Z');
    prismaMock.notification.findMany.mockResolvedValue([
      {
        id: 'n-all',
        schoolId: 'school-1',
        title: 'Toàn trường',
        content: encodeNotificationContent('Tin toàn trường', {
          targetScope: NotificationTargetScope.ALL_SCHOOL,
          priority: NotificationPriority.NORMAL,
          readBy: [],
        }),
        category: 'GENERAL',
        senderId: 'admin-1',
        createdAt: now,
        sender: { id: 'admin-1', fullName: 'BGH', role: Role.SCHOOL_ADMIN },
      },
      {
        id: 'n-class-ok',
        schoolId: 'school-1',
        title: 'Lớp 10A1',
        content: encodeNotificationContent('Tin 10A1', {
          targetScope: NotificationTargetScope.CLASS,
          targetClassId: 'class-10a1',
          targetClassName: '10A1',
          priority: NotificationPriority.URGENT,
          readBy: ['parent-1'],
        }),
        category: 'ACADEMIC',
        senderId: 'teacher-u1',
        createdAt: now,
        sender: { id: 'teacher-u1', fullName: 'GVCN 10A1', role: Role.TEACHER },
      },
      {
        id: 'n-class-other',
        schoolId: 'school-1',
        title: 'Lớp 11A1',
        content: encodeNotificationContent('Tin lớp khác', {
          targetScope: NotificationTargetScope.CLASS,
          targetClassId: 'class-11a1',
          targetClassName: '11A1',
          priority: NotificationPriority.NORMAL,
          readBy: [],
        }),
        category: 'ACADEMIC',
        senderId: 'teacher-u2',
        createdAt: now,
        sender: { id: 'teacher-u2', fullName: 'GVCN 11A1', role: Role.TEACHER },
      },
      {
        id: 'n-user-other',
        schoolId: 'school-1',
        title: 'Riêng phụ huynh khác',
        content: encodeNotificationContent('Bí mật', {
          targetScope: NotificationTargetScope.USER,
          targetUserId: 'parent-999',
          priority: NotificationPriority.NORMAL,
          readBy: [],
        }),
        category: 'GENERAL',
        senderId: 'teacher-u1',
        createdAt: now,
        sender: { id: 'teacher-u1', fullName: 'GVCN 10A1', role: Role.TEACHER },
      },
    ]);

    const inbox = await service.getInbox(
      { userId: 'parent-1', schoolId: 'school-1', role: Role.PARENT },
      {},
    );

    expect(inbox.items.map((i) => i.id)).toEqual(['n-all', 'n-class-ok']);
    expect(inbox.unreadCount).toBe(1);
    expect(prismaMock.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          schoolId: 'school-1',
          category: { notIn: ['FEED_POST', 'CHAT_MESSAGE'] },
        }),
      }),
    );
  });

  it('marks notification as read for user and persists readBy list', async () => {
    prismaMock.notification.findFirst.mockResolvedValue({
      id: 'n-all',
      schoolId: 'school-1',
      content: encodeNotificationContent('Tin toàn trường', {
        targetScope: NotificationTargetScope.ALL_SCHOOL,
        priority: NotificationPriority.NORMAL,
        readBy: ['admin-1'],
      }),
    });
    prismaMock.notification.update.mockResolvedValue({});

    const res = await service.markAsRead(
      { userId: 'parent-1', schoolId: 'school-1' },
      'n-all',
    );

    expect(res).toEqual({ id: 'n-all', isRead: true });
    expect(prismaMock.notification.update).toHaveBeenCalledTimes(1);
    const updatedContent = prismaMock.notification.update.mock.calls[0][0].data.content as string;
    expect(updatedContent).toContain('"parent-1"');
  });
});
