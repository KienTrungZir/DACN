import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateFeedCommentDto, CreateFeedPostDto } from './dto/create-feed-post.dto';

export interface FeedComment {
  id: string;
  userId: string;
  authorName: string;
  authorRole: Role;
  content: string;
  createdAt: string;
}

export interface FeedPostMeta {
  tags: string[];
  imageUrl?: string;
  pinned: boolean;
  classId?: string;
  className?: string;
  likes: string[];
  comments: FeedComment[];
}

const FEED_CATEGORY = 'FEED_POST';
const FEED_MARKER = '\n<!--CLASSO_FEED:';
const FEED_END = '-->';

export function encodeFeedContent(plain: string, meta: FeedPostMeta): string {
  return `${plain}${FEED_MARKER}${JSON.stringify(meta)}${FEED_END}`;
}

export function decodeFeedContent(raw: string): { content: string; meta: FeedPostMeta } {
  const idx = raw.lastIndexOf(FEED_MARKER);
  if (idx !== -1 && raw.endsWith(FEED_END)) {
    try {
      const parsed = JSON.parse(raw.slice(idx + FEED_MARKER.length, -FEED_END.length));
      return {
        content: raw.slice(0, idx),
        meta: {
          tags: Array.isArray(parsed.tags) ? parsed.tags : ['Chung'],
          imageUrl: parsed.imageUrl,
          pinned: Boolean(parsed.pinned),
          classId: parsed.classId,
          className: parsed.className,
          likes: Array.isArray(parsed.likes) ? parsed.likes : [],
          comments: Array.isArray(parsed.comments) ? parsed.comments : [],
        },
      };
    } catch {
      // fall through
    }
  }
  return {
    content: raw,
    meta: { tags: ['Chung'], pinned: false, likes: [], comments: [] },
  };
}

@Injectable()
export class FeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async listPosts(
    user: { userId: string; schoolId: string },
    query: { tag?: string; page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 15));

    const rows = await this.prisma.notification.findMany({
      where: { schoolId: user.schoolId, category: FEED_CATEGORY },
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: {
        sender: { select: { id: true, fullName: true } },
      },
    });

    let posts = rows.map((row) => this.formatPost(row, user.userId));
    if (query.tag && query.tag !== 'ALL') {
      posts = posts.filter((p) => p.tags.includes(query.tag!));
    }

    // Ghim lên đầu, sau đó mới nhất
    posts.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return {
      items: posts.slice((page - 1) * limit, page * limit),
      total: posts.length,
      page,
      limit,
    };
  }

  async createPost(
    user: { userId: string; schoolId: string; role: Role },
    dto: CreateFeedPostDto,
    ipAddress?: string,
  ) {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    if (!isAdmin && user.role !== Role.TEACHER) {
      throw new ForbiddenException('Chỉ Ban Giám Hiệu hoặc Giáo viên mới được đăng bài lên Bảng tin.');
    }

    let className: string | undefined;
    if (dto.classId) {
      const cls = await this.prisma.class.findFirst({
        where: { id: dto.classId, schoolId: user.schoolId },
        select: { id: true, name: true },
      });
      if (!cls) throw new NotFoundException('Không tìm thấy lớp học trong trường.');
      className = cls.name;
    }

    const meta: FeedPostMeta = {
      tags: dto.tags && dto.tags.length > 0 ? dto.tags : ['Sự kiện'],
      imageUrl: dto.imageUrl?.trim() || undefined,
      pinned: isAdmin ? Boolean(dto.pinned) : false,
      classId: dto.classId,
      className,
      likes: [],
      comments: [],
    };

    const created = await this.prisma.notification.create({
      data: {
        schoolId: user.schoolId,
        senderId: user.userId,
        title: dto.title.trim(),
        content: encodeFeedContent(dto.content.trim(), meta),
        category: FEED_CATEGORY,
      },
      include: {
        sender: { select: { id: true, fullName: true } },
      },
    });

    const formatted = this.formatPost(created, user.userId);
    this.realtimeGateway.emitToSchool(user.schoolId, 'feed:new', formatted);

    if (meta.pinned || !dto.classId) {
      await this.auditService.log({
        schoolId: user.schoolId,
        userId: user.userId,
        action: 'CREATE_FEED_POST',
        entityName: 'Notification',
        entityId: created.id,
        newValue: { title: formatted.title, pinned: formatted.pinned, tags: formatted.tags },
        ipAddress,
      });
    }

    return formatted;
  }

  async toggleLike(user: { userId: string; schoolId: string }, postId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: postId, schoolId: user.schoolId, category: FEED_CATEGORY },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy bài viết.');

    const { content, meta } = decodeFeedContent(existing.content);
    const hasLiked = meta.likes.includes(user.userId);
    meta.likes = hasLiked
      ? meta.likes.filter((id) => id !== user.userId)
      : [...meta.likes, user.userId];

    await this.prisma.notification.update({
      where: { id: existing.id },
      data: { content: encodeFeedContent(content, meta) },
    });

    return {
      id: existing.id,
      liked: !hasLiked,
      likeCount: meta.likes.length,
    };
  }

  async addComment(
    user: { userId: string; schoolId: string; role: Role },
    postId: string,
    dto: CreateFeedCommentDto,
  ) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: postId, schoolId: user.schoolId, category: FEED_CATEGORY },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy bài viết.');

    const author = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { fullName: true },
    });

    const { content, meta } = decodeFeedContent(existing.content);
    const comment: FeedComment = {
      id: randomUUID(),
      userId: user.userId,
      authorName: author?.fullName ?? 'Thành viên Classo',
      authorRole: user.role,
      content: dto.content.trim(),
      createdAt: new Date().toISOString(),
    };
    meta.comments.push(comment);

    await this.prisma.notification.update({
      where: { id: existing.id },
      data: { content: encodeFeedContent(content, meta) },
    });

    return comment;
  }

  async deletePost(
    user: { userId: string; schoolId: string; role: Role },
    postId: string,
  ) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: postId, schoolId: user.schoolId, category: FEED_CATEGORY },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy bài viết.');

    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    if (!isAdmin && existing.senderId !== user.userId) {
      throw new ForbiddenException('Bạn chỉ được xóa bài viết do chính mình đăng.');
    }

    await this.prisma.notification.delete({ where: { id: existing.id } });
    return { deleted: true, id: postId };
  }

  private formatPost(row: any, currentUserId: string) {
    const { content, meta } = decodeFeedContent(row.content ?? '');
    return {
      id: row.id,
      schoolId: row.schoolId,
      title: row.title,
      content,
      tags: meta.tags,
      imageUrl: meta.imageUrl,
      pinned: meta.pinned,
      classId: meta.classId,
      className: meta.className,
      authorId: row.senderId,
      authorName: row.sender?.fullName ?? 'Nhà trường',
      likeCount: meta.likes.length,
      likedByMe: meta.likes.includes(currentUserId),
      comments: meta.comments,
      commentCount: meta.comments.length,
      createdAt: row.createdAt,
    };
  }
}
