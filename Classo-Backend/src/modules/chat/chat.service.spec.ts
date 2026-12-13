import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import {
  buildClassRoomKey,
  buildDirectRoomKey,
  ChatService,
  encodeChatContent,
} from './chat.service';

describe('ChatService', () => {
  let service: ChatService;
  let prismaMock: any;
  let realtimeMock: any;

  beforeEach(() => {
    prismaMock = {
      class: { findFirst: jest.fn() },
      notification: {
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    realtimeMock = {
      emitToChatRoom: jest.fn(),
      emitToClass: jest.fn(),
      emitToUser: jest.fn(),
    };
    service = new ChatService(prismaMock, realtimeMock);
  });

  it('sends a CLASS message and broadcasts to both chat room and class room', async () => {
    prismaMock.class.findFirst.mockResolvedValue({ id: 'cls-10a1' });
    prismaMock.notification.create.mockImplementation(async ({ data }: any) => ({
      id: 'msg-1',
      ...data,
      createdAt: new Date('2026-12-07T09:30:00.000Z'),
      sender: { id: 'teacher-1', fullName: 'GVCN Nguyễn Văn A' },
    }));

    const roomKey = buildClassRoomKey('cls-10a1');
    const msg = await service.sendMessage(
      { userId: 'teacher-1', schoolId: 'school-1', role: Role.TEACHER },
      roomKey,
      { content: 'Chiều nay cả lớp mang theo compa nhé!' },
    );

    expect(msg.roomType).toBe('CLASS');
    expect(msg.content).toBe('Chiều nay cả lớp mang theo compa nhé!');
    expect(realtimeMock.emitToChatRoom).toHaveBeenCalledWith(
      'school-1',
      roomKey,
      'chat:message',
      expect.objectContaining({ id: 'msg-1' }),
    );
    expect(realtimeMock.emitToClass).toHaveBeenCalledWith(
      'school-1',
      'cls-10a1',
      'chat:message',
      expect.objectContaining({ id: 'msg-1' }),
    );
  });

  it('sends a 1-1 DIRECT message to recipient and blocks unauthorized 3rd user', async () => {
    const roomKey = buildDirectRoomKey('teacher-1', 'parent-1');
    prismaMock.notification.create.mockImplementation(async ({ data }: any) => ({
      id: 'msg-2',
      ...data,
      createdAt: new Date('2026-12-07T09:35:00.000Z'),
      sender: { id: 'parent-1', fullName: 'Bác Trần Văn B' },
    }));

    const msg = await service.sendMessage(
      { userId: 'parent-1', schoolId: 'school-1', role: Role.PARENT },
      roomKey,
      { content: 'Thầy ơi, em C hôm nay có chăm chú học không ạ?' },
    );

    expect(msg.roomType).toBe('DIRECT');
    expect(realtimeMock.emitToUser).toHaveBeenCalledWith(
      'teacher-1',
      'chat:message',
      expect.objectContaining({ id: 'msg-2' }),
    );

    await expect(
      service.getMessages(
        { userId: 'parent-intruder', schoolId: 'school-1', role: Role.PARENT },
        roomKey,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('marks unread messages in a room as read for the current user', async () => {
    const roomKey = buildDirectRoomKey('teacher-1', 'parent-1');
    prismaMock.notification.findMany.mockResolvedValue([
      {
        id: 'msg-2',
        schoolId: 'school-1',
        title: roomKey,
        content: encodeChatContent('Chào thầy', {
          roomType: 'DIRECT',
          recipientUserId: 'teacher-1',
          senderRole: Role.PARENT,
          attachments: [],
          readBy: ['parent-1'],
        }),
      },
    ]);
    prismaMock.notification.update.mockResolvedValue({});

    const res = await service.markRoomAsRead(
      { userId: 'teacher-1', schoolId: 'school-1', role: Role.TEACHER },
      roomKey,
    );

    expect(res).toEqual({ roomKey, markedCount: 1 });
    expect(prismaMock.notification.update).toHaveBeenCalledTimes(1);
  });
});
