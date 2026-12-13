import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SendChatMessageDto } from './dto/send-chat-message.dto';

export type ChatRoomType = 'CLASS' | 'DIRECT';

export interface ChatMessageMeta {
  roomType: ChatRoomType;
  classId?: string;
  recipientUserId?: string;
  senderRole: Role;
  attachments: string[];
  readBy: string[];
}

const CHAT_CATEGORY = 'CHAT_MESSAGE';
const CHAT_MARKER = '\n<!--CLASSO_CHAT:';
const CHAT_END = '-->';

export function buildDirectRoomKey(userA: string, userB: string): string {
  const [first, second] = [userA, userB].sort();
  return `dm:${first}_${second}`;
}

export function buildClassRoomKey(classId: string): string {
  return `class:${classId}`;
}

export function encodeChatContent(plain: string, meta: ChatMessageMeta): string {
  return `${plain}${CHAT_MARKER}${JSON.stringify(meta)}${CHAT_END}`;
}

export function decodeChatContent(raw: string): { content: string; meta: ChatMessageMeta } {
  const idx = raw.lastIndexOf(CHAT_MARKER);
  if (idx !== -1 && raw.endsWith(CHAT_END)) {
    try {
      const parsed = JSON.parse(raw.slice(idx + CHAT_MARKER.length, -CHAT_END.length));
      return {
        content: raw.slice(0, idx),
        meta: {
          roomType: parsed.roomType === 'DIRECT' ? 'DIRECT' : 'CLASS',
          classId: parsed.classId,
          recipientUserId: parsed.recipientUserId,
          senderRole: parsed.senderRole ?? Role.PARENT,
          attachments: Array.isArray(parsed.attachments) ? parsed.attachments : [],
          readBy: Array.isArray(parsed.readBy) ? parsed.readBy : [],
        },
      };
    } catch {
      // fall through
    }
  }
  return {
    content: raw,
    meta: { roomType: 'CLASS', senderRole: Role.PARENT, attachments: [], readBy: [] },
  };
}

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async listRooms(user: { userId: string; schoolId: string; role: Role }) {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;

    const rows = await this.prisma.notification.findMany({
      where: { schoolId: user.schoolId, category: CHAT_CATEGORY },
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: { sender: { select: { id: true, fullName: true } } },
    });

    const roomMap = new Map<
      string,
      {
        roomKey: string;
        name: string;
        subtitle: string;
        roomType: ChatRoomType;
        memberCount: number;
        lastMessage: string;
        lastSenderName: string;
        lastAt: Date | null;
        unreadCount: number;
      }
    >();

    // 1. Tự động khám phá các phòng Lớp & phòng Chat 1-1 hợp lệ từ Database
    if (typeof this.prisma.class?.findMany === 'function') {
      const classes = await this.prisma.class.findMany({
        where: { schoolId: user.schoolId },
        include: {
          homeroomTeacher: {
            include: { user: { select: { id: true, fullName: true, phone: true } } },
          },
          assignments: {
            include: {
              subject: { select: { name: true } },
              teacher: {
                include: { user: { select: { id: true, fullName: true, phone: true } } },
              },
            },
          },
          students: {
            include: {
              student: {
                select: {
                  id: true,
                  fullName: true,
                  userId: true,
                  parents: {
                    include: {
                      parent: { select: { id: true, fullName: true, phone: true } },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: [{ gradeLevel: 'asc' }, { name: 'asc' }],
      });

      const relevantClasses = classes.filter((cls) => {
        if (isAdmin) return true;
        if (user.role === Role.TEACHER) {
          return (
            cls.homeroomTeacher?.user?.id === user.userId ||
            cls.assignments.some((a) => a.teacher.user.id === user.userId)
          );
        }
        if (user.role === Role.STUDENT) {
          return cls.students.some((s) => s.student.userId === user.userId);
        }
        if (user.role === Role.PARENT) {
          return cls.students.some((s) =>
            s.student.parents.some((p) => p.parentId === user.userId),
          );
        }
        return false;
      });

      for (const cls of relevantClasses) {
        const classKey = buildClassRoomKey(cls.id);
        const memberSet = new Set<string>();
        if (cls.homeroomTeacher?.user?.id) memberSet.add(cls.homeroomTeacher.user.id);
        for (const a of cls.assignments) memberSet.add(a.teacher.user.id);
        for (const cs of cls.students) {
          if (cs.student.userId) memberSet.add(cs.student.userId);
          for (const rel of cs.student.parents) memberSet.add(rel.parentId);
        }

        roomMap.set(classKey, {
          roomKey: classKey,
          name: `Nhóm Lớp ${cls.name}`,
          subtitle: cls.homeroomTeacher?.user?.fullName
            ? `GVCN: ${cls.homeroomTeacher.user.fullName} · ${cls.students.length} HS`
            : `Khối ${cls.gradeLevel} · ${cls.students.length} HS`,
          roomType: 'CLASS',
          memberCount: Math.max(memberSet.size, cls.students.length + 1),
          lastMessage: '',
          lastSenderName: '',
          lastAt: null,
          unreadCount: 0,
        });

        // Tạo sẵn phòng Chat 1-1 theo đúng quan hệ thực tế trong CSDL
        if (user.role === Role.PARENT) {
          if (cls.homeroomTeacher?.user && cls.homeroomTeacher.user.id !== user.userId) {
            const dmKey = buildDirectRoomKey(user.userId, cls.homeroomTeacher.user.id);
            roomMap.set(dmKey, {
              roomKey: dmKey,
              name: `GVCN ${cls.homeroomTeacher.user.fullName}`,
              subtitle: `Chat 1-1 riêng tư · Lớp ${cls.name}`,
              roomType: 'DIRECT',
              memberCount: 2,
              lastMessage: '',
              lastSenderName: '',
              lastAt: null,
              unreadCount: 0,
            });
          }
          for (const a of cls.assignments) {
            if (a.teacher.user.id !== user.userId) {
              const dmKey = buildDirectRoomKey(user.userId, a.teacher.user.id);
              if (!roomMap.has(dmKey)) {
                roomMap.set(dmKey, {
                  roomKey: dmKey,
                  name: `GV ${a.teacher.user.fullName} (${a.subject.name})`,
                  subtitle: `Chat 1-1 bộ môn · Lớp ${cls.name}`,
                  roomType: 'DIRECT',
                  memberCount: 2,
                  lastMessage: '',
                  lastSenderName: '',
                  lastAt: null,
                  unreadCount: 0,
                });
              }
            }
          }
        } else if (user.role === Role.TEACHER || isAdmin) {
          if (isAdmin && cls.homeroomTeacher?.user && cls.homeroomTeacher.user.id !== user.userId) {
            const dmKey = buildDirectRoomKey(user.userId, cls.homeroomTeacher.user.id);
            if (!roomMap.has(dmKey)) {
              roomMap.set(dmKey, {
                roomKey: dmKey,
                name: `GVCN ${cls.homeroomTeacher.user.fullName}`,
                subtitle: `Chat 1-1 BGH ↔ GVCN Lớp ${cls.name}`,
                roomType: 'DIRECT',
                memberCount: 2,
                lastMessage: '',
                lastSenderName: '',
                lastAt: null,
                unreadCount: 0,
              });
            }
          }
          for (const cs of cls.students) {
            for (const rel of cs.student.parents) {
              if (rel.parentId === user.userId) continue;
              const dmKey = buildDirectRoomKey(user.userId, rel.parentId);
              if (!roomMap.has(dmKey)) {
                roomMap.set(dmKey, {
                  roomKey: dmKey,
                  name: `PH ${rel.parent.fullName}`,
                  subtitle: `Phụ huynh em ${cs.student.fullName} (Lớp ${cls.name})`,
                  roomType: 'DIRECT',
                  memberCount: 2,
                  lastMessage: '',
                  lastSenderName: '',
                  lastAt: null,
                  unreadCount: 0,
                });
              }
            }
          }
        } else if (user.role === Role.STUDENT) {
          if (cls.homeroomTeacher?.user && cls.homeroomTeacher.user.id !== user.userId) {
            const dmKey = buildDirectRoomKey(user.userId, cls.homeroomTeacher.user.id);
            roomMap.set(dmKey, {
              roomKey: dmKey,
              name: `GVCN ${cls.homeroomTeacher.user.fullName}`,
              subtitle: `Hỏi bài / Trao đổi riêng · Lớp ${cls.name}`,
              roomType: 'DIRECT',
              memberCount: 2,
              lastMessage: '',
              lastSenderName: '',
              lastAt: null,
              unreadCount: 0,
            });
          }
        }
      }
    }

    // 2. Gộp lịch sử tin nhắn thực tế vào các phòng
    for (const row of rows) {
      const roomKey = row.title;
      const { content, meta } = decodeChatContent(row.content);

      if (meta.roomType === 'DIRECT') {
        const isParticipant =
          row.senderId === user.userId ||
          meta.recipientUserId === user.userId ||
          roomKey.includes(user.userId);
        if (!isAdmin && !isParticipant) continue;
      }

      const isUnread = !meta.readBy.includes(user.userId);
      const existing = roomMap.get(roomKey);
      if (!existing) {
        roomMap.set(roomKey, {
          roomKey,
          name: meta.roomType === 'CLASS' ? `Phòng lớp ${roomKey.replace('class:', '')}` : `Hội thoại 1-1`,
          subtitle: meta.roomType === 'CLASS' ? 'Trao đổi lớp học' : 'Trò chuyện riêng tư',
          roomType: meta.roomType,
          memberCount: meta.roomType === 'CLASS' ? 10 : 2,
          lastMessage: content,
          lastSenderName: row.sender?.fullName ?? 'Thành viên',
          lastAt: row.createdAt,
          unreadCount: isUnread ? 1 : 0,
        });
      } else {
        if (!existing.lastAt) {
          existing.lastMessage = content;
          existing.lastSenderName = row.sender?.fullName ?? 'Thành viên';
          existing.lastAt = row.createdAt;
        }
        if (isUnread) {
          existing.unreadCount += 1;
        }
      }
    }

    const sortedRooms = Array.from(roomMap.values()).sort((a, b) => {
      if (a.roomType !== b.roomType) return a.roomType === 'CLASS' ? -1 : 1;
      const tA = a.lastAt ? new Date(a.lastAt).getTime() : 0;
      const tB = b.lastAt ? new Date(b.lastAt).getTime() : 0;
      return tB - tA;
    });

    return { rooms: sortedRooms };
  }

  async getMessages(
    user: { userId: string; schoolId: string; role: Role },
    roomKey: string,
    limit = 50,
  ) {
    await this.assertRoomAccess(user, roomKey);

    const rows = await this.prisma.notification.findMany({
      where: { schoolId: user.schoolId, category: CHAT_CATEGORY, title: roomKey },
      orderBy: { createdAt: 'asc' },
      take: Math.min(200, Math.max(1, Number(limit) || 50)),
      include: { sender: { select: { id: true, fullName: true } } },
    });

    return {
      roomKey,
      messages: rows.map((row) => this.formatMessage(row, user.userId)),
    };
  }

  async sendMessage(
    user: { userId: string; schoolId: string; role: Role },
    roomKey: string,
    dto: SendChatMessageDto,
  ) {
    const roomInfo = await this.assertRoomAccess(user, roomKey);

    const meta: ChatMessageMeta = {
      roomType: roomInfo.roomType,
      classId: roomInfo.classId,
      recipientUserId: roomInfo.recipientUserId,
      senderRole: user.role,
      attachments: dto.attachments ?? [],
      readBy: [user.userId],
    };

    const created = await this.prisma.notification.create({
      data: {
        schoolId: user.schoolId,
        senderId: user.userId,
        title: roomKey,
        content: encodeChatContent(dto.content.trim(), meta),
        category: CHAT_CATEGORY,
      },
      include: { sender: { select: { id: true, fullName: true } } },
    });

    const formatted = this.formatMessage(created, user.userId);
    this.realtimeGateway.emitToChatRoom(user.schoolId, roomKey, 'chat:message', formatted);

    if (roomInfo.roomType === 'DIRECT' && roomInfo.recipientUserId) {
      this.realtimeGateway.emitToUser(roomInfo.recipientUserId, 'chat:message', formatted);
    } else if (roomInfo.roomType === 'CLASS' && roomInfo.classId) {
      this.realtimeGateway.emitToClass(user.schoolId, roomInfo.classId, 'chat:message', formatted);
    }

    return formatted;
  }

  async markRoomAsRead(
    user: { userId: string; schoolId: string; role: Role },
    roomKey: string,
  ) {
    await this.assertRoomAccess(user, roomKey);

    const rows = await this.prisma.notification.findMany({
      where: { schoolId: user.schoolId, category: CHAT_CATEGORY, title: roomKey },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    let markedCount = 0;
    for (const row of rows) {
      const { content, meta } = decodeChatContent(row.content);
      if (!meta.readBy.includes(user.userId)) {
        meta.readBy.push(user.userId);
        await this.prisma.notification.update({
          where: { id: row.id },
          data: { content: encodeChatContent(content, meta) },
        });
        markedCount += 1;
      }
    }

    return { roomKey, markedCount };
  }

  private async assertRoomAccess(
    user: { userId: string; schoolId: string; role: Role },
    roomKey: string,
  ): Promise<{ roomType: ChatRoomType; classId?: string; recipientUserId?: string }> {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;

    if (roomKey.startsWith('class:')) {
      const classId = roomKey.slice('class:'.length).trim();
      if (!classId) throw new BadRequestException('Mã phòng lớp không hợp lệ.');

      const cls = await this.prisma.class.findFirst({
        where: { id: classId, schoolId: user.schoolId },
        select: { id: true },
      });
      if (!cls) throw new NotFoundException('Không tìm thấy lớp học trong trường.');

      return { roomType: 'CLASS', classId };
    }

    if (roomKey.startsWith('dm:')) {
      const pair = roomKey.slice('dm:'.length).split('_');
      if (pair.length !== 2 || !pair[0] || !pair[1]) {
        throw new BadRequestException('Mã phòng chat 1-1 không hợp lệ (dm:userA_userB).');
      }
      const [u1, u2] = pair;
      if (!isAdmin && user.userId !== u1 && user.userId !== u2) {
        throw new ForbiddenException('Bạn không thuộc cuộc trò chuyện riêng tư này.');
      }
      const recipientUserId = user.userId === u1 ? u2 : u1;
      return { roomType: 'DIRECT', recipientUserId };
    }

    throw new BadRequestException('Định dạng roomKey phải bắt đầu bằng "class:" hoặc "dm:".');
  }

  private formatMessage(row: any, currentUserId: string) {
    const { content, meta } = decodeChatContent(row.content ?? '');
    return {
      id: row.id,
      roomKey: row.title,
      roomType: meta.roomType,
      senderId: row.senderId,
      senderName: row.sender?.fullName ?? 'Thành viên',
      senderRole: meta.senderRole,
      content,
      attachments: meta.attachments,
      isRead: meta.readBy.includes(currentUserId),
      createdAt: row.createdAt,
    };
  }
}
