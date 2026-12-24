import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  CreateNotificationDto,
  NotificationCategory,
  NotificationPriority,
  NotificationTargetScope,
} from './dto/create-notification.dto';
import { RegisterDeviceTokenDto } from './dto/register-device-token.dto';

export const NOTIFICATION_DISPATCH_QUEUE = 'notification-dispatch';

export interface NotificationMetadata {
  targetScope: NotificationTargetScope;
  targetGrade?: number;
  targetClassId?: string;
  targetClassName?: string;
  targetUserId?: string;
  targetUserName?: string;
  priority: NotificationPriority;
  readBy: string[];
  requireAcknowledge?: boolean;
  acknowledgedBy?: string[];
}

export interface NotificationDispatchJobData {
  notificationId: string;
  schoolId: string;
  title: string;
  content: string;
  category: string;
  senderName: string;
  metadata: NotificationMetadata;
  createdAt: string;
}

const META_MARKER = '\n<!--CLASSO_META:';
const META_END = '-->';
const INTERNAL_CATEGORIES = ['FEED_POST', 'CHAT_MESSAGE'];

export function encodeNotificationContent(plainContent: string, meta: NotificationMetadata): string {
  return `${plainContent}${META_MARKER}${JSON.stringify(meta)}${META_END}`;
}

export function decodeNotificationContent(rawContent: string): {
  content: string;
  metadata: NotificationMetadata;
} {
  const idx = rawContent.lastIndexOf(META_MARKER);
  if (idx !== -1 && rawContent.endsWith(META_END)) {
    const plain = rawContent.slice(0, idx);
    const jsonStr = rawContent.slice(idx + META_MARKER.length, -META_END.length);
    try {
      const parsed = JSON.parse(jsonStr) as Partial<NotificationMetadata>;
      return {
        content: plain,
        metadata: {
          targetScope: parsed.targetScope ?? NotificationTargetScope.ALL_SCHOOL,
          targetGrade: parsed.targetGrade,
          targetClassId: parsed.targetClassId,
          targetClassName: parsed.targetClassName,
          targetUserId: parsed.targetUserId,
          targetUserName: parsed.targetUserName,
          priority: parsed.priority ?? NotificationPriority.NORMAL,
          readBy: Array.isArray(parsed.readBy) ? parsed.readBy : [],
          requireAcknowledge: Boolean(parsed.requireAcknowledge),
          acknowledgedBy: Array.isArray(parsed.acknowledgedBy) ? parsed.acknowledgedBy : [],
        },
      };
    } catch {
      // fall through to default metadata
    }
  }

  return {
    content: rawContent,
    metadata: {
      targetScope: NotificationTargetScope.ALL_SCHOOL,
      priority: NotificationPriority.NORMAL,
      readBy: [],
    },
  };
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
    @InjectQueue(NOTIFICATION_DISPATCH_QUEUE)
    private readonly dispatchQueue: Queue<NotificationDispatchJobData>,
  ) {}

  async create(
    user: { userId: string; schoolId: string; role: Role },
    dto: CreateNotificationDto,
    ipAddress?: string,
  ) {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;
    if (!isAdmin && user.role !== Role.TEACHER) {
      throw new ForbiddenException('Chỉ Ban Giám Hiệu hoặc Giáo viên mới được gửi thông báo.');
    }

    if (
      !isAdmin &&
      (dto.targetScope === NotificationTargetScope.ALL_SCHOOL ||
        dto.targetScope === NotificationTargetScope.GRADE)
    ) {
      throw new ForbiddenException(
        'Giáo viên chỉ được gửi thông báo trong phạm vi Lớp phụ trách hoặc Cá nhân.',
      );
    }

    let targetClassName: string | undefined;
    let targetUserName: string | undefined;

    if (dto.targetScope === NotificationTargetScope.GRADE) {
      if (!dto.targetGrade) {
        throw new BadRequestException('Vui lòng chọn Khối lớp (targetGrade).');
      }
    }

    if (dto.targetScope === NotificationTargetScope.CLASS) {
      if (!dto.targetClassId) {
        throw new BadRequestException('Vui lòng chọn Lớp học (targetClassId).');
      }
      const cls = await this.prisma.class.findFirst({
        where: { id: dto.targetClassId, schoolId: user.schoolId },
        select: { id: true, name: true, homeroomTeacherId: true },
      });
      if (!cls) {
        throw new NotFoundException('Không tìm thấy lớp học trong trường.');
      }

      if (!isAdmin) {
        await this.verifyTeacherClassAccess(user.userId, user.schoolId, cls.id, cls.homeroomTeacherId);
      }
      targetClassName = cls.name;
    }

    if (dto.targetScope === NotificationTargetScope.USER) {
      if (!dto.targetUserId) {
        throw new BadRequestException('Vui lòng chọn Người nhận (targetUserId).');
      }
      const recipient = await this.prisma.user.findFirst({
        where: {
          id: dto.targetUserId,
          schoolRoles: { some: { schoolId: user.schoolId } },
        },
        select: { id: true, fullName: true },
      });
      if (!recipient) {
        throw new NotFoundException('Không tìm thấy người nhận trong trường.');
      }
      targetUserName = recipient.fullName;
    }

    const metadata: NotificationMetadata = {
      targetScope: dto.targetScope,
      targetGrade: dto.targetScope === NotificationTargetScope.GRADE ? dto.targetGrade : undefined,
      targetClassId: dto.targetScope === NotificationTargetScope.CLASS ? dto.targetClassId : undefined,
      targetClassName,
      targetUserId: dto.targetScope === NotificationTargetScope.USER ? dto.targetUserId : undefined,
      targetUserName,
      priority: dto.priority ?? NotificationPriority.NORMAL,
      readBy: [user.userId],
      requireAcknowledge: Boolean(dto.requireAcknowledge),
      acknowledgedBy: [],
    };

    const category = dto.category ?? NotificationCategory.GENERAL;
    const encodedContent = encodeNotificationContent(dto.content.trim(), metadata);

    const created = await this.prisma.notification.create({
      data: {
        schoolId: user.schoolId,
        senderId: user.userId,
        title: dto.title.trim(),
        content: encodedContent,
        category,
      },
      include: {
        sender: { select: { id: true, fullName: true } },
      },
    });

    // Ghi AuditLog với thông báo Toàn trường hoặc Khẩn cấp
    if (
      dto.targetScope === NotificationTargetScope.ALL_SCHOOL ||
      metadata.priority === NotificationPriority.URGENT
    ) {
      await this.auditService.log({
        schoolId: user.schoolId,
        userId: user.userId,
        action: 'SEND_NOTIFICATION',
        entityName: 'Notification',
        entityId: created.id,
        newValue: {
          title: created.title,
          category,
          targetScope: metadata.targetScope,
          targetGrade: metadata.targetGrade,
          targetClassId: metadata.targetClassId,
          priority: metadata.priority,
        },
        ipAddress,
      });
    }

    const jobData: NotificationDispatchJobData = {
      notificationId: created.id,
      schoolId: user.schoolId,
      title: created.title,
      content: dto.content.trim(),
      category: created.category,
      senderName: created.sender?.fullName ?? 'Nhà trường',
      metadata,
      createdAt: created.createdAt.toISOString(),
    };

    // Đẩy vào BullMQ để fan-out không chặn HTTP response
    try {
      await this.dispatchQueue.add('dispatch', jobData, {
        removeOnComplete: true,
        attempts: 3,
      });
    } catch (err) {
      this.logger.warn(`BullMQ unavailable, falling back to direct WS emit: ${err}`);
      await this.dispatchRealtimeNotification(jobData);
    }

    return this.formatNotification(created, user.userId);
  }

  async dispatchRealtimeNotification(job: NotificationDispatchJobData) {
    const payload = {
      id: job.notificationId,
      title: job.title,
      content: job.content,
      category: job.category,
      priority: job.metadata.priority,
      targetScope: job.metadata.targetScope,
      targetGrade: job.metadata.targetGrade,
      targetClassId: job.metadata.targetClassId,
      targetClassName: job.metadata.targetClassName,
      senderName: job.senderName,
      createdAt: job.createdAt,
    };

    if (job.metadata.targetScope === NotificationTargetScope.ALL_SCHOOL) {
      this.realtimeGateway.emitToSchool(job.schoolId, 'notification:new', payload);
      const pushCount = await this.dispatchPushNotifications(job.schoolId, null, payload);
      return { deliveredTo: 'ALL_SCHOOL', pushCount };
    }

    if (job.metadata.targetScope === NotificationTargetScope.USER && job.metadata.targetUserId) {
      this.realtimeGateway.emitToUser(job.metadata.targetUserId, 'notification:new', payload);
      const pushCount = await this.dispatchPushNotifications(
        job.schoolId,
        [job.metadata.targetUserId],
        payload,
      );
      return { deliveredTo: job.metadata.targetUserId, pushCount };
    }

    if (job.metadata.targetScope === NotificationTargetScope.CLASS && job.metadata.targetClassId) {
      this.realtimeGateway.emitToClass(job.schoolId, job.metadata.targetClassId, 'notification:new', payload);
      const userIds = await this.resolveClassRecipientUserIds(job.schoolId, [job.metadata.targetClassId]);
      for (const uid of userIds) {
        this.realtimeGateway.emitToUser(uid, 'notification:new', payload);
      }
      const pushCount = await this.dispatchPushNotifications(job.schoolId, userIds, payload);
      return { deliveredCount: userIds.length, pushCount };
    }

    if (job.metadata.targetScope === NotificationTargetScope.GRADE && job.metadata.targetGrade) {
      const classes = await this.prisma.class.findMany({
        where: { schoolId: job.schoolId, gradeLevel: job.metadata.targetGrade },
        select: { id: true },
      });
      const classIds = classes.map((c) => c.id);
      for (const cid of classIds) {
        this.realtimeGateway.emitToClass(job.schoolId, cid, 'notification:new', payload);
      }
      const userIds = await this.resolveClassRecipientUserIds(job.schoolId, classIds);
      for (const uid of userIds) {
        this.realtimeGateway.emitToUser(uid, 'notification:new', payload);
      }
      const pushCount = await this.dispatchPushNotifications(job.schoolId, userIds, payload);
      return { deliveredCount: userIds.length, pushCount };
    }

    return { deliveredCount: 0 };
  }

  async getInbox(
    user: { userId: string; schoolId: string; role: Role },
    query: { category?: string; unreadOnly?: boolean; page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const where: any = { schoolId: user.schoolId };
    if (query.category && query.category !== 'ALL') {
      if (INTERNAL_CATEGORIES.includes(query.category)) {
        return { items: [], total: 0, unreadCount: 0, page, limit };
      }
      where.category = query.category;
    } else {
      where.category = { notIn: INTERNAL_CATEGORIES };
    }

    const [rows, scopeContext] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: {
          sender: { select: { id: true, fullName: true } },
        },
      }),
      this.resolveUserScopeContext(user),
    ]);

    const visible = rows
      .map((row) => this.formatNotification(row, user.userId))
      .filter((item) => this.isVisibleToUser(item, user, scopeContext));

    const unreadCount = visible.filter((item) => !item.isRead).length;
    const filtered = query.unreadOnly ? visible.filter((item) => !item.isRead) : visible;
    const paginated = filtered.slice((page - 1) * limit, page * limit);

    return {
      items: paginated,
      total: filtered.length,
      unreadCount,
      page,
      limit,
    };
  }

  async getSentHistory(
    user: { userId: string; schoolId: string; role: Role },
    query: { page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;

    const where: any = {
      schoolId: user.schoolId,
      category: { notIn: INTERNAL_CATEGORIES },
    };
    if (!isAdmin) {
      where.senderId = user.userId;
    }

    const [rows, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          sender: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      items: rows.map((row) => this.formatNotification(row, user.userId)),
      total,
      page,
      limit,
    };
  }

  async markAsRead(user: { userId: string; schoolId: string }, notificationId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, schoolId: user.schoolId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy thông báo.');
    }

    const decoded = decodeNotificationContent(existing.content);
    if (!decoded.metadata.readBy.includes(user.userId)) {
      decoded.metadata.readBy.push(user.userId);
      await this.prisma.notification.update({
        where: { id: existing.id },
        data: {
          content: encodeNotificationContent(decoded.content, decoded.metadata),
        },
      });
    }

    return { id: existing.id, isRead: true };
  }

  async markAllAsRead(user: { userId: string; schoolId: string; role: Role }) {
    const inbox = await this.getInbox(user, { unreadOnly: true, page: 1, limit: 100 });
    for (const item of inbox.items) {
      await this.markAsRead(user, item.id);
    }
    return { markedCount: inbox.items.length };
  }

  async getRecipientsSummary(user: { userId: string; schoolId: string; role: Role }) {
    const isAdmin = user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN;

    const [schoolRoles, allClasses] = await Promise.all([
      this.prisma.userSchoolRole.findMany({
        where: { schoolId: user.schoolId },
        include: {
          user: { select: { id: true, fullName: true, phone: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.class.findMany({
        where: { schoolId: user.schoolId },
        include: {
          homeroomTeacher: {
            select: { id: true, userId: true, user: { select: { fullName: true } } },
          },
          assignments: {
            include: { teacher: { select: { userId: true } } },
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
      }),
    ]);

    const visibleClasses = isAdmin
      ? allClasses
      : allClasses.filter(
          (c) =>
            c.homeroomTeacher?.userId === user.userId ||
            c.assignments.some((a) => a.teacher.userId === user.userId),
        );

    const gradeRecipientMap = new Map<number, Set<string>>();
    const classSummaries = visibleClasses.map((c) => {
      const recipientIds = new Set<string>();
      for (const cs of c.students) {
        if (cs.student.userId) recipientIds.add(cs.student.userId);
        for (const rel of cs.student.parents) {
          recipientIds.add(rel.parentId);
        }
      }
      if (!gradeRecipientMap.has(c.gradeLevel)) {
        gradeRecipientMap.set(c.gradeLevel, new Set<string>());
      }
      const gradeSet = gradeRecipientMap.get(c.gradeLevel)!;
      recipientIds.forEach((id) => gradeSet.add(id));

      return {
        id: c.id,
        name: c.name,
        gradeLevel: c.gradeLevel,
        homeroomTeacherName: c.homeroomTeacher?.user?.fullName ?? null,
        studentCount: c.students.length,
        recipientCount: Math.max(recipientIds.size, c.students.length),
      };
    });

    // Tính cả các khối khác cho Admin
    if (isAdmin) {
      for (const c of allClasses) {
        if (!gradeRecipientMap.has(c.gradeLevel)) {
          gradeRecipientMap.set(c.gradeLevel, new Set<string>());
        }
        const gSet = gradeRecipientMap.get(c.gradeLevel)!;
        for (const cs of c.students) {
          if (cs.student.userId) gSet.add(cs.student.userId);
          for (const rel of cs.student.parents) gSet.add(rel.parentId);
        }
      }
    }

    const gradeCounts: Record<number, number> = {};
    gradeRecipientMap.forEach((set, grade) => {
      gradeCounts[grade] = set.size;
    });

    const uniqueUserMap = new Map<
      string,
      { id: string; fullName: string; phone: string; role: Role; label: string }
    >();

    if (isAdmin) {
      for (const sr of schoolRoles) {
        if (sr.userId === user.userId) continue;
        uniqueUserMap.set(sr.userId, {
          id: sr.userId,
          fullName: sr.user.fullName,
          phone: sr.user.phone,
          role: sr.role,
          label: `${sr.user.fullName} (${sr.role} · ${sr.user.phone})`,
        });
      }
    } else {
      for (const c of visibleClasses) {
        for (const cs of c.students) {
          for (const rel of cs.student.parents) {
            uniqueUserMap.set(rel.parent.id, {
              id: rel.parent.id,
              fullName: rel.parent.fullName,
              phone: rel.parent.phone,
              role: Role.PARENT,
              label: `PH ${rel.parent.fullName} (con ${cs.student.fullName} · ${c.name})`,
            });
          }
        }
      }
    }

    const totalSchoolRecipients = new Set(schoolRoles.map((r) => r.userId)).size;

    return {
      totalSchoolRecipients,
      gradeCounts,
      classes: classSummaries,
      users: Array.from(uniqueUserMap.values()),
    };
  }

  private async verifyTeacherClassAccess(
    userId: string,
    schoolId: string,
    classId: string,
    homeroomTeacherId: string | null,
  ) {
    const teacher = await this.prisma.teacher.findFirst({
      where: { userId, schoolId },
      select: { id: true },
    });
    if (!teacher) {
      throw new ForbiddenException('Không tìm thấy hồ sơ giáo viên.');
    }
    if (homeroomTeacherId === teacher.id) {
      return;
    }
    const assigned = await this.prisma.teacherAssignment.findFirst({
      where: { teacherId: teacher.id, classId, class: { schoolId } },
      select: { id: true },
    });
    if (!assigned) {
      throw new ForbiddenException('Bạn không có quyền gửi thông báo tới lớp này.');
    }
  }

  private async resolveUserScopeContext(user: {
    userId: string;
    schoolId: string;
    role: Role;
  }): Promise<{ classIds: Set<string>; gradeLevels: Set<number> }> {
    const classIds = new Set<string>();
    const gradeLevels = new Set<number>();

    if (user.role === Role.PARENT) {
      const relations = await this.prisma.parentStudentRelation.findMany({
        where: { parentId: user.userId, student: { schoolId: user.schoolId } },
        select: { studentId: true },
      });
      const studentIds = relations.map((r) => r.studentId);
      if (studentIds.length > 0) {
        const enrollments = await this.prisma.classStudent.findMany({
          where: { studentId: { in: studentIds }, class: { schoolId: user.schoolId } },
          include: { class: { select: { id: true, gradeLevel: true } } },
        });
        for (const e of enrollments) {
          classIds.add(e.class.id);
          gradeLevels.add(e.class.gradeLevel);
        }
      }
    } else if (user.role === Role.STUDENT) {
      const student = await this.prisma.student.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        select: { id: true },
      });
      if (student) {
        const enrollments = await this.prisma.classStudent.findMany({
          where: { studentId: student.id, class: { schoolId: user.schoolId } },
          include: { class: { select: { id: true, gradeLevel: true } } },
        });
        for (const e of enrollments) {
          classIds.add(e.class.id);
          gradeLevels.add(e.class.gradeLevel);
        }
      }
    } else if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        select: { id: true },
      });
      if (teacher) {
        const [homerooms, assignments] = await Promise.all([
          this.prisma.class.findMany({
            where: { schoolId: user.schoolId, homeroomTeacherId: teacher.id },
            select: { id: true, gradeLevel: true },
          }),
          this.prisma.teacherAssignment.findMany({
            where: { teacherId: teacher.id, class: { schoolId: user.schoolId } },
            include: { class: { select: { id: true, gradeLevel: true } } },
          }),
        ]);
        for (const c of homerooms) {
          classIds.add(c.id);
          gradeLevels.add(c.gradeLevel);
        }
        for (const a of assignments) {
          classIds.add(a.class.id);
          gradeLevels.add(a.class.gradeLevel);
        }
      }
    }

    return { classIds, gradeLevels };
  }

  private async resolveClassRecipientUserIds(
    schoolId: string,
    classIds: string[],
  ): Promise<string[]> {
    if (classIds.length === 0) return [];
    const enrollments = await this.prisma.classStudent.findMany({
      where: { classId: { in: classIds }, class: { schoolId } },
      select: { studentId: true, student: { select: { userId: true } } },
    });

    const userIdSet = new Set<string>();
    const studentIds: string[] = [];
    for (const e of enrollments) {
      studentIds.push(e.studentId);
      if (e.student?.userId) userIdSet.add(e.student.userId);
    }

    if (studentIds.length > 0) {
      const parentRels = await this.prisma.parentStudentRelation.findMany({
        where: { studentId: { in: studentIds }, student: { schoolId } },
        select: { parentId: true },
      });
      for (const rel of parentRels) {
        userIdSet.add(rel.parentId);
      }
    }

    return Array.from(userIdSet);
  }

  private isVisibleToUser(
    item: ReturnType<NotificationsService['formatNotification']>,
    user: { userId: string; role: Role },
    scopeContext: { classIds: Set<string>; gradeLevels: Set<number> },
  ): boolean {
    if (user.role === Role.SCHOOL_ADMIN || user.role === Role.SUPER_ADMIN) {
      return true;
    }
    if (item.senderId === user.userId) {
      return true;
    }
    switch (item.targetScope) {
      case NotificationTargetScope.ALL_SCHOOL:
        return true;
      case NotificationTargetScope.GRADE:
        return item.targetGrade !== undefined && scopeContext.gradeLevels.has(item.targetGrade);
      case NotificationTargetScope.CLASS:
        return item.targetClassId !== undefined && scopeContext.classIds.has(item.targetClassId);
      case NotificationTargetScope.USER:
        return item.targetUserId === user.userId;
      default:
        return false;
    }
  }

  async registerDeviceToken(
    user: { userId: string; schoolId: string },
    dto: RegisterDeviceTokenDto,
  ) {
    const cleanToken = dto.token.trim();
    if (!cleanToken) {
      throw new BadRequestException('FCM token không được để trống.');
    }

    const record = await this.prisma.deviceToken.upsert({
      where: { token: cleanToken },
      update: {
        schoolId: user.schoolId,
        userId: user.userId,
        platform: dto.platform ?? 'ANDROID',
        deviceName: dto.deviceName?.trim() || undefined,
        isActive: true,
        lastUsedAt: new Date(),
      },
      create: {
        schoolId: user.schoolId,
        userId: user.userId,
        token: cleanToken,
        platform: dto.platform ?? 'ANDROID',
        deviceName: dto.deviceName?.trim() || null,
        isActive: true,
      },
    });

    return {
      id: record.id,
      platform: record.platform,
      deviceName: record.deviceName,
      isActive: record.isActive,
      lastUsedAt: record.lastUsedAt,
    };
  }

  async unregisterDeviceToken(user: { userId: string; schoolId: string }, token: string) {
    const cleanToken = token.trim();
    if (!cleanToken) {
      throw new BadRequestException('FCM token không được để trống.');
    }

    const result = await this.prisma.deviceToken.updateMany({
      where: {
        schoolId: user.schoolId,
        userId: user.userId,
        token: cleanToken,
      },
      data: { isActive: false },
    });

    return { unregistered: result.count > 0, count: result.count };
  }

  async listMyDevices(user: { userId: string; schoolId: string }) {
    const devices = await this.prisma.deviceToken.findMany({
      where: {
        schoolId: user.schoolId,
        userId: user.userId,
        isActive: true,
      },
      orderBy: { lastUsedAt: 'desc' },
      select: {
        id: true,
        platform: true,
        deviceName: true,
        isActive: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });

    return { devices, total: devices.length };
  }

  private async dispatchPushNotifications(
    schoolId: string,
    userIds: string[] | null,
    payload: {
      id: string;
      title: string;
      content: string;
      category: string;
      priority: NotificationPriority;
    },
  ): Promise<number> {
    if (!this.prisma.deviceToken?.findMany) {
      return 0;
    }

    const where: any = { schoolId, isActive: true };
    if (userIds !== null) {
      if (userIds.length === 0) return 0;
      where.userId = { in: userIds };
    }

    const devices = await this.prisma.deviceToken.findMany({
      where,
      select: { token: true, platform: true },
      take: 500,
    });

    if (devices.length === 0) {
      return 0;
    }

    const fcmKey = process.env.FCM_SERVER_KEY;
    if (fcmKey) {
      try {
        await fetch('https://fcm.googleapis.com/fcm/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `key=${fcmKey}`,
          },
          body: JSON.stringify({
            registration_ids: devices.map((d) => d.token),
            notification: {
              title: payload.title,
              body: payload.content.slice(0, 180),
            },
            data: {
              notificationId: payload.id,
              category: payload.category,
              priority: payload.priority,
              route: '/notifications',
            },
          }),
        });
      } catch (err) {
        this.logger.warn(`FCM push delivery failed: ${(err as Error).message}`);
      }
    } else {
      this.logger.log(
        `[FCM Dev Mode] Prepared push "${payload.title}" for ${devices.length} active device(s) in school ${schoolId}.`,
      );
    }

    return devices.length;
  }

  /** Phụ huynh/người dùng bấm "Đã đọc và xác nhận" cho thông báo quan trọng */
  async acknowledge(
    user: { userId: string; schoolId: string; role: Role },
    notificationId: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.notification.findFirst({
      where: {
        id: notificationId,
        schoolId: user.schoolId,
        category: { notIn: INTERNAL_CATEGORIES },
      },
      include: { sender: { select: { id: true, fullName: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy thông báo.');
    }

    const { content, metadata } = decodeNotificationContent(existing.content);
    const now = new Date();

    await this.prisma.notificationAcknowledgement.upsert({
      where: {
        notificationId_userId: {
          notificationId: existing.id,
          userId: user.userId,
        },
      },
      update: { acknowledgedAt: now, ipAddress: ipAddress ?? null },
      create: {
        schoolId: user.schoolId,
        notificationId: existing.id,
        userId: user.userId,
        readAt: now,
        acknowledgedAt: now,
        ipAddress: ipAddress ?? null,
      },
    });

    const nextReadBy = metadata.readBy.includes(user.userId)
      ? metadata.readBy
      : [...metadata.readBy, user.userId];
    const ackList = metadata.acknowledgedBy ?? [];
    const nextAckBy = ackList.includes(user.userId) ? ackList : [...ackList, user.userId];

    const updated = await this.prisma.notification.update({
      where: { id: existing.id },
      data: {
        content: encodeNotificationContent(content, {
          ...metadata,
          readBy: nextReadBy,
          acknowledgedBy: nextAckBy,
        }),
      },
      include: { sender: { select: { id: true, fullName: true } } },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'ACKNOWLEDGE_NOTIFICATION',
      entityName: 'Notification',
      entityId: existing.id,
      newValue: { title: existing.title, acknowledgedAt: now.toISOString() },
      ipAddress,
    });

    return this.formatNotification(updated, user.userId);
  }

  /** BGH / GVCN xem thống kê ai đã xác nhận / chưa xem thông báo quan trọng */
  async getReceipts(
    user: { userId: string; schoolId: string; role: Role },
    notificationId: string,
  ) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, schoolId: user.schoolId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy thông báo.');
    }

    const { metadata } = decodeNotificationContent(existing.content);
    let targetUserIds: string[] = [];

    if (metadata.targetScope === NotificationTargetScope.ALL_SCHOOL) {
      const roles = await this.prisma.userSchoolRole.findMany({
        where: { schoolId: user.schoolId, role: Role.PARENT },
        select: { userId: true },
      });
      targetUserIds = Array.from(new Set(roles.map((r) => r.userId)));
    } else if (metadata.targetScope === NotificationTargetScope.GRADE && metadata.targetGrade) {
      const classes = await this.prisma.class.findMany({
        where: { schoolId: user.schoolId, gradeLevel: metadata.targetGrade },
        select: { id: true },
      });
      targetUserIds = await this.resolveParentRecipientUserIds(
        user.schoolId,
        classes.map((c) => c.id),
      );
    } else if (metadata.targetScope === NotificationTargetScope.CLASS && metadata.targetClassId) {
      targetUserIds = await this.resolveParentRecipientUserIds(user.schoolId, [
        metadata.targetClassId,
      ]);
    } else if (metadata.targetScope === NotificationTargetScope.USER && metadata.targetUserId) {
      targetUserIds = [metadata.targetUserId];
    }

    const [users, ackRows] = await Promise.all([
      targetUserIds.length > 0
        ? this.prisma.user.findMany({
            where: { id: { in: targetUserIds } },
            select: {
              id: true,
              fullName: true,
              phone: true,
              parentRelations: {
                where: { student: { schoolId: user.schoolId } },
                select: {
                  student: {
                    select: {
                      fullName: true,
                      classes: { select: { class: { select: { name: true } } } },
                    },
                  },
                },
              },
            },
          })
        : Promise.resolve([]),
      this.prisma.notificationAcknowledgement.findMany({
        where: { schoolId: user.schoolId, notificationId: existing.id },
      }),
    ]);

    const ackMap = new Map(ackRows.map((a) => [a.userId, a]));

    const acknowledged: Array<{
      userId: string;
      fullName: string;
      phone: string;
      studentNames: string;
      acknowledgedAt: string;
    }> = [];
    const pending: Array<{
      userId: string;
      fullName: string;
      phone: string;
      studentNames: string;
      hasRead: boolean;
    }> = [];

    for (const u of users) {
      const studentNames = u.parentRelations
        .map((r) => {
          const cn = r.student.classes[0]?.class?.name;
          return cn ? `${r.student.fullName} (${cn})` : r.student.fullName;
        })
        .join(', ');
      const ack = ackMap.get(u.id);
      if (ack?.acknowledgedAt) {
        acknowledged.push({
          userId: u.id,
          fullName: u.fullName,
          phone: u.phone,
          studentNames,
          acknowledgedAt: ack.acknowledgedAt.toISOString(),
        });
      } else {
        pending.push({
          userId: u.id,
          fullName: u.fullName,
          phone: u.phone,
          studentNames,
          hasRead: metadata.readBy.includes(u.id),
        });
      }
    }

    return {
      notificationId: existing.id,
      title: existing.title,
      requireAcknowledge: Boolean(metadata.requireAcknowledge),
      totalRecipients: users.length,
      acknowledgedCount: acknowledged.length,
      pendingCount: pending.length,
      acknowledged,
      pending,
    };
  }

  /** Nhắc lại qua WebSocket & Push chỉ tới các phụ huynh chưa xác nhận */
  async remindUnacknowledged(
    user: { userId: string; schoolId: string; role: Role },
    notificationId: string,
  ) {
    const receipts = await this.getReceipts(user, notificationId);
    const pendingUserIds = receipts.pending.map((p) => p.userId);

    for (const uid of pendingUserIds) {
      this.realtimeGateway.emitToUser(uid, 'notification:new', {
        id: notificationId,
        title: `[Nhắc lại] ${receipts.title}`,
        content: 'Nhà trường nhắc bạn đọc và bấm xác nhận thông báo quan trọng này.',
        category: 'URGENT',
        priority: 'URGENT',
        requireAcknowledge: true,
        isReminder: true,
        createdAt: new Date().toISOString(),
      });
    }

    if (pendingUserIds.length > 0) {
      await this.auditService.log({
        schoolId: user.schoolId,
        userId: user.userId,
        action: 'REMIND_NOTIFICATION',
        entityName: 'Notification',
        entityId: notificationId,
        newValue: { remindedCount: pendingUserIds.length },
      });
    }

    return {
      notificationId,
      remindedCount: pendingUserIds.length,
    };
  }

  private async resolveParentRecipientUserIds(
    schoolId: string,
    classIds: string[],
  ): Promise<string[]> {
    if (classIds.length === 0) return [];
    const enrollments = await this.prisma.classStudent.findMany({
      where: { classId: { in: classIds }, class: { schoolId } },
      select: { studentId: true },
    });
    const studentIds = enrollments.map((e) => e.studentId);
    if (studentIds.length === 0) return [];
    const rels = await this.prisma.parentStudentRelation.findMany({
      where: { studentId: { in: studentIds }, student: { schoolId } },
      select: { parentId: true },
    });
    return Array.from(new Set(rels.map((r) => r.parentId)));
  }

  private formatNotification(row: any, currentUserId: string) {
    const { content, metadata } = decodeNotificationContent(row.content ?? '');
    const ackBy = metadata.acknowledgedBy ?? [];
    return {
      id: row.id,
      schoolId: row.schoolId,
      title: row.title,
      content,
      category: row.category,
      priority: metadata.priority,
      targetScope: metadata.targetScope,
      targetGrade: metadata.targetGrade,
      targetClassId: metadata.targetClassId,
      targetClassName: metadata.targetClassName,
      targetUserId: metadata.targetUserId,
      targetUserName: metadata.targetUserName,
      senderId: row.senderId,
      senderName: row.sender?.fullName ?? 'Nhà trường',
      senderRole: row.sender?.role ?? Role.SCHOOL_ADMIN,
      isRead: metadata.readBy.includes(currentUserId),
      readCount: metadata.readBy.length,
      requireAcknowledge: Boolean(metadata.requireAcknowledge),
      isAcknowledged: ackBy.includes(currentUserId),
      acknowledgedCount: ackBy.length,
      createdAt: row.createdAt,
    };
  }
}
