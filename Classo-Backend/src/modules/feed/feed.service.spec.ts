import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { encodeFeedContent, FeedService } from './feed.service';

describe('FeedService', () => {
  let service: FeedService;
  let prismaMock: any;
  let auditMock: any;
  let realtimeMock: any;

  beforeEach(() => {
    prismaMock = {
      class: { findFirst: jest.fn() },
      user: { findUnique: jest.fn() },
      notification: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    auditMock = { log: jest.fn().mockResolvedValue(undefined) };
    realtimeMock = { emitToSchool: jest.fn() };
    service = new FeedService(prismaMock, auditMock, realtimeMock);
  });

  it('publishes a pinned school feed post, emits WebSocket feed:new, and writes AuditLog', async () => {
    prismaMock.notification.create.mockImplementation(async ({ data }: any) => ({
      id: 'post-1',
      ...data,
      createdAt: new Date('2026-12-07T09:00:00.000Z'),
      sender: { id: 'admin-1', fullName: 'Hiệu trưởng Nguyễn Minh' },
    }));

    const post = await service.createPost(
      { userId: 'admin-1', schoolId: 'school-1', role: Role.SCHOOL_ADMIN },
      {
        title: 'Hội thi STEM 2026',
        content: 'Đăng ký trước 20/12.',
        tags: ['Sự kiện', 'Câu lạc bộ'],
        pinned: true,
      },
    );

    expect(post.pinned).toBe(true);
    expect(post.tags).toEqual(['Sự kiện', 'Câu lạc bộ']);
    expect(realtimeMock.emitToSchool).toHaveBeenCalledWith(
      'school-1',
      'feed:new',
      expect.objectContaining({ id: 'post-1' }),
    );
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CREATE_FEED_POST' }),
    );
  });

  it('blocks STUDENT or PARENT from creating a feed post', async () => {
    await expect(
      service.createPost(
        { userId: 'stu-1', schoolId: 'school-1', role: Role.STUDENT },
        { title: 'Test', content: 'Test' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('toggles like and appends comment on a feed post', async () => {
    const rawContent = encodeFeedContent('Nội dung bài viết', {
      tags: ['Học tập'],
      pinned: false,
      likes: [],
      comments: [],
    });
    prismaMock.notification.findFirst.mockResolvedValue({
      id: 'post-1',
      schoolId: 'school-1',
      content: rawContent,
    });
    prismaMock.notification.update.mockResolvedValue({});
    prismaMock.user.findUnique.mockResolvedValue({ fullName: 'Bác Trần Văn B' });

    const likeRes = await service.toggleLike(
      { userId: 'parent-1', schoolId: 'school-1' },
      'post-1',
    );
    expect(likeRes).toEqual({ id: 'post-1', liked: true, likeCount: 1 });

    const comment = await service.addComment(
      { userId: 'parent-1', schoolId: 'school-1', role: Role.PARENT },
      'post-1',
      { content: 'Tuyệt vời quá!' },
    );
    expect(comment.authorName).toBe('Bác Trần Văn B');
    expect(comment.content).toBe('Tuyệt vời quá!');
  });
});
