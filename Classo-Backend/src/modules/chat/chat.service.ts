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
        roomType: ChatRoomType;
        lastMessage: string;
        lastSenderName: string;
        lastAt: Date;
        unreadCount: number;
      }
    >();

    for (const row of rows) {
      const roomKey = row.title;
      const { content, meta } = decodeChatContent(row.content);

      // Chỉ hiện phòng DM nếu người dùng là 1 trong 2 thành viên (hoặc Admin)
      if (meta.roomType === 'DIRECT') {
        const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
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
          roomType: meta.roomType,
          lastMessage: content,
          lastSenderName: row.sender?.fullName ?? 'Thành viên',
          lastAt: row.createdAt,
          unreadCount: isUnread ? 1 : 0,
        });
      } else if (isUnread) {
        existing.unreadCount += 1;
      }
    }

    return { rooms: Array.from(roomMap.values()) };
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
