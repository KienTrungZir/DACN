import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  CreateCameraDto,
  DEFAULT_AI_CONFIG_BY_ZONE,
  DEFAULT_PARENT_SCHEDULE,
  IngestAiCameraEventDto,
  ParentViewSchedule,
  ReviewCameraAlertDto,
  UpdateCameraDto,
} from './dto/camera.dto';

export const CLASSO_VISION_DEFAULT_SECRET = 'classo_vision_local_secret_2026';

@Injectable()
export class CamerasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway?: RealtimeGateway,
  ) {}

  /**
   * Kiểm tra xem thời điểm hiện tại (giờ VN UTC+7) có nằm trong khung giờ cho phép Phụ huynh xem camera không.
   */
  isWithinParentSchedule(schedule: ParentViewSchedule | null | undefined, now = new Date()): {
    allowed: boolean;
    reason?: string;
  } {
    const cfg = schedule ?? DEFAULT_PARENT_SCHEDULE;
    // Quy đổi sang giờ Việt Nam (UTC+7)
    const vnDate = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const jsDay = vnDate.getUTCDay(); // 0=CN, 1=T2..6=T7
    const vnDay = jsDay === 0 ? 1 : jsDay + 1; // 2..7, 1=CN
    const allowedDays = Array.isArray(cfg.allowedDays) ? cfg.allowedDays : [2, 3, 4, 5, 6];

    if (!allowedDays.includes(vnDay)) {
      return {
        allowed: false,
        reason: 'Camera chỉ mở cho Phụ huynh vào các ngày đi học (Thứ 2 – Thứ 6).',
      };
    }

    const hh = String(vnDate.getUTCHours()).padStart(2, '0');
    const mm = String(vnDate.getUTCMinutes()).padStart(2, '0');
    const currentHm = `${hh}:${mm}`;

    const windows = Array.isArray(cfg.windows) && cfg.windows.length > 0
      ? cfg.windows
      : DEFAULT_PARENT_SCHEDULE.windows;

    const inside = windows.some((w) => currentHm >= w.start && currentHm <= w.end);
    if (!inside) {
      const rangeText = windows.map((w) => `${w.start}–${w.end}`).join(' & ');
      return {
        allowed: false,
        reason: `Ngoài khung giờ mở camera Phụ huynh (${rangeText}; tự ẩn giờ ngủ trưa bán trú theo Nghị định 13/2023).`,
      };
    }

    return { allowed: true };
  }

  /** Mask SĐT cho Watermark động Nghị định 13/2023/NĐ-CP */
  private maskPhone(phone?: string): string {
    if (!phone || phone.length < 7) return '***';
    return `${phone.slice(0, 4)}***${phone.slice(-3)}`;
  }

  /**
   * Lấy danh sách Camera theo đúng vai trò:
   * - SCHOOL_ADMIN / SUPER_ADMIN: Toàn trường (có lọc zoneType, gradeLevel, status).
   * - TEACHER: Chỉ camera các lớp mình chủ nhiệm.
   * - PARENT: Chỉ camera các lớp con mình đang học (kèm trạng thái canViewNow theo khung giờ).
   * - STUDENT: Bị chặn 403 Forbidden tuyệt đối.
   */
  async listCameras(
    user: JwtUserPayload,
    filters?: { zoneType?: string; gradeLevel?: number; status?: string; search?: string },
  ) {
    if (user.role === Role.STUDENT) {
      throw new ForbiddenException(
        'Tài khoản Học sinh không có quyền truy cập hệ thống Camera lớp học (Nghị định 13/2023/NĐ-CP).',
      );
    }

    const where: any = { schoolId: user.schoolId };

    if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { userId: user.userId, schoolId: user.schoolId },
        include: { homeroomClasses: { select: { id: true } } },
      });
      const classIds = (teacher?.homeroomClasses ?? []).map((c) => c.id);
      if (classIds.length === 0) return { items: [], kpis: { total: 0, online: 0, offline: 0, parentEnabled: 0, aiEnabled: 0 } };
      where.classId = { in: classIds };
    } else if (user.role === Role.PARENT) {
      const rels = await this.prisma.parentStudentRelation.findMany({
        where: { parentId: user.userId, student: { schoolId: user.schoolId } },
        include: {
          student: {
            select: {
              fullName: true,
              classes: { select: { classId: true } },
            },
          },
        },
      });
      const classIds = Array.from(
        new Set(rels.flatMap((r) => r.student.classes.map((c) => c.classId))),
      );
      if (classIds.length === 0) {
        return { items: [], kpis: { total: 0, online: 0, offline: 0, parentEnabled: 0, aiEnabled: 0 } };
      }
      where.classId = { in: classIds };
    }

    if (filters?.zoneType) where.zoneType = filters.zoneType;
    if (filters?.status) where.status = filters.status;
    if (filters?.gradeLevel) {
      where.class = { gradeLevel: Number(filters.gradeLevel) };
    }

    const rows = await this.prisma.classroomCamera.findMany({
      where,
      include: {
        class: {
          select: {
            id: true,
            name: true,
            gradeLevel: true,
            roomNumber: true,
            homeroomTeacher: { include: { user: { select: { fullName: true } } } },
          },
        },
        _count: {
          select: {
            alerts: { where: { status: 'NEW' } },
          },
        },
      },
      orderBy: [{ zoneType: 'asc' }, { name: 'asc' }],
    });

    const filtered = filters?.search?.trim()
      ? rows.filter((r) => {
          const q = filters.search!.trim().toLowerCase();
          return (
            r.name.toLowerCase().includes(q) ||
            (r.location ?? '').toLowerCase().includes(q) ||
            (r.class?.name ?? '').toLowerCase().includes(q)
          );
        })
      : rows;

    const now = new Date();
    const items = filtered.map((cam) => {
      const scheduleCheck = this.isWithinParentSchedule(
        cam.parentViewSchedule as unknown as ParentViewSchedule | null,
        now,
      );
      const canParentViewNow = cam.parentViewEnabled && cam.status === 'ONLINE' && scheduleCheck.allowed;
      return {
        ...cam,
        className: cam.class?.name ?? null,
        gradeLevel: cam.class?.gradeLevel ?? null,
        roomNumber: cam.class?.roomNumber ?? null,
        homeroomTeacherName: cam.class?.homeroomTeacher?.user.fullName ?? null,
        newAlertCount: cam._count.alerts,
        canViewNow:
          user.role === Role.PARENT
            ? canParentViewNow
            : cam.status === 'ONLINE',
        parentBlockedReason:
          user.role === Role.PARENT && !canParentViewNow
            ? !cam.parentViewEnabled
              ? 'Ban Giám Hiệu đang tắt quyền xem camera cho lớp này.'
              : cam.status !== 'ONLINE'
                ? 'Camera hiện đang bảo trì hoặc mất kết nối.'
                : scheduleCheck.reason
            : null,
      };
    });

    const kpis = {
      total: items.length,
      online: items.filter((i) => i.status === 'ONLINE').length,
      offline: items.filter((i) => i.status !== 'ONLINE').length,
      parentEnabled: items.filter((i) => i.parentViewEnabled).length,
      aiEnabled: items.filter((i) => i.aiEnabled).length,
    };

    return { items, kpis };
  }

  async createCamera(user: JwtUserPayload, dto: CreateCameraDto, ipAddress?: string) {
    if (dto.classId) {
      const cls = await this.prisma.class.findFirst({
        where: { id: dto.classId, schoolId: user.schoolId },
      });
      if (!cls) throw new BadRequestException('Lớp học không thuộc trường này.');
    }

    const zoneType = dto.zoneType ?? 'CLASSROOM';
    const mergedAiConfig = {
      ...(DEFAULT_AI_CONFIG_BY_ZONE[zoneType] ?? DEFAULT_AI_CONFIG_BY_ZONE.CLASSROOM),
      ...(dto.aiConfig ?? {}),
    };

    const created = await this.prisma.classroomCamera.create({
      data: {
        schoolId: user.schoolId,
        classId: dto.classId || null,
        name: dto.name.trim(),
        zoneType,
        location: dto.location?.trim() || null,
        streamProtocol: dto.streamProtocol ?? 'DEMO_LIVE',
        streamUrl: dto.streamUrl.trim(),
        status: dto.status ?? 'ONLINE',
        resolution: dto.resolution ?? '1080p',
        isAudioEnabled: dto.isAudioEnabled ?? false,
        parentViewEnabled: dto.parentViewEnabled ?? false,
        parentViewSchedule: (dto.parentViewSchedule ?? DEFAULT_PARENT_SCHEDULE) as any,
        aiEnabled: dto.aiEnabled ?? true,
        aiConfig: mergedAiConfig as any,
        lastHeartbeatAt: new Date(),
      },
      include: { class: { select: { id: true, name: true, gradeLevel: true } } },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'CREATE_CAMERA',
      entityName: 'ClassroomCamera',
      entityId: created.id,
      newValue: {
        name: created.name,
        zoneType: created.zoneType,
        classId: created.classId,
        parentViewEnabled: created.parentViewEnabled,
        aiEnabled: created.aiEnabled,
      },
      ipAddress,
    });

    return created;
  }

  async updateCamera(
    user: JwtUserPayload,
    cameraId: string,
    dto: UpdateCameraDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.classroomCamera.findFirst({
      where: { id: cameraId, schoolId: user.schoolId },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy camera trong trường.');

    if (dto.classId) {
      const cls = await this.prisma.class.findFirst({
        where: { id: dto.classId, schoolId: user.schoolId },
      });
      if (!cls) throw new BadRequestException('Lớp học không thuộc trường này.');
    }

    const updated = await this.prisma.classroomCamera.update({
      where: { id: existing.id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.classId !== undefined ? { classId: dto.classId || null } : {}),
        ...(dto.zoneType !== undefined ? { zoneType: dto.zoneType } : {}),
        ...(dto.location !== undefined ? { location: dto.location?.trim() || null } : {}),
        ...(dto.streamProtocol !== undefined ? { streamProtocol: dto.streamProtocol } : {}),
        ...(dto.streamUrl !== undefined ? { streamUrl: dto.streamUrl.trim() } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.resolution !== undefined ? { resolution: dto.resolution } : {}),
        ...(dto.isAudioEnabled !== undefined ? { isAudioEnabled: dto.isAudioEnabled } : {}),
        ...(dto.parentViewEnabled !== undefined ? { parentViewEnabled: dto.parentViewEnabled } : {}),
        ...(dto.parentViewSchedule !== undefined
          ? { parentViewSchedule: dto.parentViewSchedule as any }
          : {}),
        ...(dto.aiEnabled !== undefined ? { aiEnabled: dto.aiEnabled } : {}),
        ...(dto.aiConfig !== undefined
          ? {
              aiConfig: {
                ...((existing.aiConfig as Record<string, any>) ?? {}),
                ...dto.aiConfig,
              } as any,
            }
          : {}),
      },
      include: { class: { select: { id: true, name: true, gradeLevel: true } } },
    });

    const isToggleParent =
      dto.parentViewEnabled !== undefined && dto.parentViewEnabled !== existing.parentViewEnabled;

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: isToggleParent ? 'TOGGLE_PARENT_CAMERA_ACCESS' : 'UPDATE_CAMERA',
      entityName: 'ClassroomCamera',
      entityId: updated.id,
      oldValue: {
        status: existing.status,
        parentViewEnabled: existing.parentViewEnabled,
        aiEnabled: existing.aiEnabled,
      },
      newValue: {
        name: updated.name,
        status: updated.status,
        parentViewEnabled: updated.parentViewEnabled,
        aiEnabled: updated.aiEnabled,
      },
      ipAddress,
    });

    return updated;
  }

  async deleteCamera(user: JwtUserPayload, cameraId: string, ipAddress?: string) {
    const existing = await this.prisma.classroomCamera.findFirst({
      where: { id: cameraId, schoolId: user.schoolId },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy camera trong trường.');

    await this.prisma.classroomCamera.delete({ where: { id: existing.id } });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'DELETE_CAMERA',
      entityName: 'ClassroomCamera',
      entityId: existing.id,
      oldValue: { name: existing.name, zoneType: existing.zoneType },
      ipAddress,
    });

    return { deleted: true, id: existing.id };
  }

  async pingCamera(user: JwtUserPayload, cameraId: string) {
    const existing = await this.prisma.classroomCamera.findFirst({
      where: { id: cameraId, schoolId: user.schoolId },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy camera.');

    const now = new Date();
    const updated = await this.prisma.classroomCamera.update({
      where: { id: existing.id },
      data: { lastHeartbeatAt: now },
    });

    return {
      id: updated.id,
      status: updated.status,
      latencyMs: updated.status === 'ONLINE' ? Math.floor(18 + Math.random() * 25) : null,
      lastHeartbeatAt: now.toISOString(),
    };
  }

  /**
   * Cấp phiên xem Camera (có kiểm tra quyền + khung giờ NĐ 13 + ghi AuditLog + Watermark động).
   */
  async createAccessSession(user: JwtUserPayload, cameraId: string, ipAddress?: string) {
    if (user.role === Role.STUDENT) {
      throw new ForbiddenException('Học sinh không được phép xem luồng camera lớp học.');
    }

    const cam = await this.prisma.classroomCamera.findFirst({
      where: { id: cameraId, schoolId: user.schoolId },
      include: { class: { select: { id: true, name: true, gradeLevel: true } } },
    });
    if (!cam) throw new NotFoundException('Không tìm thấy camera trong trường của bạn.');

    if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { userId: user.userId, schoolId: user.schoolId },
        include: { homeroomClasses: { select: { id: true } } },
      });
      const allowed = (teacher?.homeroomClasses ?? []).some((c) => c.id === cam.classId);
      if (!allowed) {
        throw new ForbiddenException('Giáo viên chỉ được xem camera của lớp mình chủ nhiệm.');
      }
    } else if (user.role === Role.PARENT) {
      if (!cam.classId) {
        throw new ForbiddenException('Phụ huynh chỉ được xem camera lớp học của con mình.');
      }
      const rel = await this.prisma.parentStudentRelation.findFirst({
        where: {
          parentId: user.userId,
          student: {
            schoolId: user.schoolId,
            classes: { some: { classId: cam.classId } },
          },
        },
      });
      if (!rel) {
        throw new ForbiddenException('Bạn chỉ được phép xem camera lớp mà con bạn đang theo học.');
      }
      if (!cam.parentViewEnabled) {
        throw new ForbiddenException('Ban Giám Hiệu hiện đang tắt quyền xem camera cho lớp này.');
      }
      const sched = this.isWithinParentSchedule(
        cam.parentViewSchedule as unknown as ParentViewSchedule | null,
      );
      if (!sched.allowed) {
        throw new ForbiddenException(sched.reason);
      }
    }

    const watermarkText = `${user.fullName || user.role} · ${this.maskPhone(user.phone)} · NĐ13/2023`;

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'VIEW_CAMERA_STREAM',
      entityName: 'ClassroomCamera',
      entityId: cam.id,
      newValue: {
        cameraName: cam.name,
        className: cam.class?.name ?? null,
        role: user.role,
      },
      ipAddress,
    });

    return {
      cameraId: cam.id,
      cameraName: cam.name,
      streamProtocol: cam.streamProtocol,
      streamUrl: cam.streamUrl,
      resolution: cam.resolution,
      watermarkText,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };
  }

  /**
   * Webhook nhận sự kiện phát hiện xô xát / té ngã 2 tầng từ dịch vụ Python Classo-Vision.
   */
  async ingestAiEvent(
    dto: IngestAiCameraEventDto,
    visionSecret?: string,
    actorUser?: JwtUserPayload,
    ipAddress?: string,
  ) {
    if (!actorUser) {
      const expected = process.env.CLASSO_VISION_SECRET || CLASSO_VISION_DEFAULT_SECRET;
      if (!visionSecret || visionSecret !== expected) {
        throw new UnauthorizedException('X-Vision-Secret không hợp lệ.');
      }
    }

    const cam = await this.prisma.classroomCamera.findFirst({
      where: actorUser
        ? { id: dto.cameraId, schoolId: actorUser.schoolId }
        : { id: dto.cameraId },
      include: { class: { select: { id: true, name: true } } },
    });
    if (!cam) throw new NotFoundException('Không tìm thấy camera tương ứng với cameraId.');

    const alert = await this.prisma.cameraAlertEvent.create({
      data: {
        schoolId: cam.schoolId,
        cameraId: cam.id,
        classId: cam.classId,
        eventType: dto.eventType ?? 'FIGHT_SUSPECTED',
        severity: dto.severity ?? 'HIGH',
        stage1Score: dto.stage1Score ?? null,
        peakArmSpeed: dto.peakArmSpeed ?? null,
        maxPairIou: dto.maxPairIou ?? null,
        trackIds: (dto.trackIds ?? []) as any,
        stage2Verified: dto.stage2Verified ?? false,
        stage2Category: dto.stage2Category ?? null,
        stage2Reason: dto.stage2Reason ?? null,
        clipUrl: dto.clipUrl ?? null,
        thumbnailUrl: dto.thumbnailUrl ?? null,
        status: 'NEW',
        occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(),
      },
      include: {
        camera: { select: { id: true, name: true, zoneType: true, location: true } },
        class: { select: { id: true, name: true } },
      },
    });

    await this.auditService.log({
      schoolId: cam.schoolId,
      userId: actorUser?.userId ?? null,
      action: 'CAMERA_AI_ALERT',
      entityName: 'CameraAlertEvent',
      entityId: alert.id,
      newValue: {
        cameraName: cam.name,
        eventType: alert.eventType,
        severity: alert.severity,
        peakArmSpeed: alert.peakArmSpeed,
        stage2Verified: alert.stage2Verified,
        stage2Category: alert.stage2Category,
      },
      ipAddress,
    });

    // Đẩy cảnh báo realtime qua Socket.io tới Ban Giám Hiệu & GV của trường
    try {
      this.realtimeGateway?.server
        ?.to(`school:${cam.schoolId}`)
        .emit('camera:alert', {
          id: alert.id,
          cameraId: cam.id,
          cameraName: cam.name,
          className: cam.class?.name ?? null,
          eventType: alert.eventType,
          severity: alert.severity,
          stage2Verified: alert.stage2Verified,
          stage2Category: alert.stage2Category,
          stage2Reason: alert.stage2Reason,
          peakArmSpeed: alert.peakArmSpeed,
          occurredAt: alert.occurredAt,
        });
    } catch {
      // ignore websocket errors in test / offline mode
    }

    return alert;
  }

  async listAlerts(user: JwtUserPayload, filters?: { status?: string; limit?: number }) {
    const where: any = { schoolId: user.schoolId };
    if (filters?.status && filters.status !== 'ALL') {
      where.status = filters.status;
    }

    const items = await this.prisma.cameraAlertEvent.findMany({
      where,
      include: {
        camera: { select: { id: true, name: true, zoneType: true, location: true } },
        class: { select: { id: true, name: true, gradeLevel: true } },
        reviewer: { select: { id: true, fullName: true } },
      },
      orderBy: { occurredAt: 'desc' },
      take: Math.min(100, Math.max(1, filters?.limit ?? 30)),
    });

    const newCount = await this.prisma.cameraAlertEvent.count({
      where: { schoolId: user.schoolId, status: 'NEW' },
    });

    return { items, newCount };
  }

  async reviewAlert(
    user: JwtUserPayload,
    alertId: string,
    dto: ReviewCameraAlertDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.cameraAlertEvent.findFirst({
      where: { id: alertId, schoolId: user.schoolId },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy cảnh báo AI.');

    const updated = await this.prisma.cameraAlertEvent.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        reviewNote: dto.reviewNote?.trim() || null,
        reviewedBy: user.userId,
        reviewedAt: new Date(),
      },
      include: {
        camera: { select: { id: true, name: true, zoneType: true } },
        class: { select: { id: true, name: true } },
        reviewer: { select: { id: true, fullName: true } },
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'REVIEW_CAMERA_ALERT',
      entityName: 'CameraAlertEvent',
      entityId: updated.id,
      oldValue: { status: existing.status },
      newValue: { status: updated.status, reviewNote: updated.reviewNote },
      ipAddress,
    });

    return updated;
  }

  async getCameraAuditLogs(schoolId: string, limit = 25) {
    const rows = await this.prisma.auditLog.findMany({
      where: {
        schoolId,
        action: {
          in: [
            'CREATE_CAMERA',
            'UPDATE_CAMERA',
            'DELETE_CAMERA',
            'TOGGLE_PARENT_CAMERA_ACCESS',
            'VIEW_CAMERA_STREAM',
            'CAMERA_AI_ALERT',
            'REVIEW_CAMERA_ALERT',
          ],
        },
      },
      include: {
        user: { select: { fullName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((r) => ({ ...r, actor: r.user }));
  }

  /**
   * Khởi tạo idempotent 9 camera + 3 sự kiện AI mẫu cho Trường Tiểu học Kim Đồng
   * (có thể gọi từ seed hoặc nút "Khởi tạo nhanh 9 Camera chuẩn" trên trang BGH).
   */
  async seedSchoolCameras(schoolId: string, actorUserId?: string) {
    const existingCount = await this.prisma.classroomCamera.count({ where: { schoolId } });
    if (existingCount > 0) {
      return { seededCameras: 0, seededAlerts: 0, existingCount };
    }

    const classes = await this.prisma.class.findMany({
      where: { schoolId },
      orderBy: [{ gradeLevel: 'asc' }, { name: 'asc' }],
    });

    const createdCameras: Array<{ id: string; name: string; zoneType: string; classId: string | null }> = [];

    const normalVideos = [
      '/videos/cam_normal_1.mp4',
      '/videos/cam_normal_2.mp4',
      '/videos/cam_normal_3.mp4',
      '/videos/cam_normal_4.mp4',
    ];

    for (let idx = 0; idx < classes.length; idx++) {
      const cls = classes[idx];
      const cam = await this.prisma.classroomCamera.create({
        data: {
          schoolId,
          classId: cls.id,
          name: `Camera 0${idx + 1} — Lớp ${cls.name} (${cls.roomNumber ?? 'Phòng học'})`,
          zoneType: 'CLASSROOM',
          location: `Góc trên bảng đen · ${cls.roomNumber ?? `Khối ${cls.gradeLevel}`}`,
          streamProtocol: 'HLS',
          streamUrl: normalVideos[idx % normalVideos.length],
          status: 'ONLINE',
          resolution: '1080p',
          isAudioEnabled: false,
          // Mở sẵn cho lớp 5A1 & 2A1 để Phụ huynh 0900000004 (2 con) trải nghiệm ngay
          parentViewEnabled: cls.name === '5A1' || cls.name === '2A1',
          parentViewSchedule: DEFAULT_PARENT_SCHEDULE as any,
          aiEnabled: true,
          aiConfig: DEFAULT_AI_CONFIG_BY_ZONE.CLASSROOM as any,
          lastHeartbeatAt: new Date(),
        },
      });
      createdCameras.push(cam);
    }

    const commonZones = [
      {
        name: 'Camera 07 — Cổng Chính (Số 15 Phố Kim Đồng)',
        zoneType: 'GATE',
        location: 'Làn đón Khối 1, 2, 3 · Cổng Chính',
        streamUrl: '/videos/cam_normal_3.mp4',
        status: 'ONLINE',
      },
      {
        name: 'Camera 08 — Bếp ăn & Phòng chia suất Bán trú',
        zoneType: 'CANTEEN',
        location: 'Tầng 1 Nhà A · Khu kiểm thực 3 bước',
        streamUrl: '/videos/cam_normal_4.mp4',
        status: 'ONLINE',
      },
      {
        name: 'Camera 09 — Sân chơi & Thư viện Xanh',
        zoneType: 'PLAYGROUND',
        location: 'Sân trường trung tâm · Góc nhà B',
        streamUrl: '/videos/cam_alert_pushing.mp4',
        status: 'ONLINE',
      },
    ];

    for (const z of commonZones) {
      const cam = await this.prisma.classroomCamera.create({
        data: {
          schoolId,
          classId: null,
          name: z.name,
          zoneType: z.zoneType,
          location: z.location,
          streamProtocol: 'HLS',
          streamUrl: z.streamUrl,
          status: z.status,
          resolution: '1080p',
          isAudioEnabled: false,
          parentViewEnabled: false,
          parentViewSchedule: DEFAULT_PARENT_SCHEDULE as any,
          aiEnabled: true,
          aiConfig: (DEFAULT_AI_CONFIG_BY_ZONE[z.zoneType] ?? DEFAULT_AI_CONFIG_BY_ZONE.HALLWAY) as any,
          lastHeartbeatAt: new Date(),
        },
      });
      createdCameras.push(cam);
    }

    const playgroundCam = createdCameras.find((c) => c.zoneType === 'PLAYGROUND') ?? createdCameras[0];
    const cam5A1 = createdCameras.find((c) => c.name.includes('5A1')) ?? createdCameras[0];
    const cam1A1 = createdCameras.find((c) => c.name.includes('1A1')) ?? createdCameras[0];

    const now = Date.now();
    await this.prisma.cameraAlertEvent.createMany({
      data: [
        {
          schoolId,
          cameraId: playgroundCam.id,
          classId: null,
          eventType: 'FIGHT_SUSPECTED',
          severity: 'HIGH',
          stage1Score: 0.89,
          peakArmSpeed: 3.42,
          maxPairIou: 0.24,
          trackIds: [12, 19],
          stage2Verified: true,
          stage2Category: 'PUSHING',
          stage2Reason:
            'Tầng 2 (Gemini Vision — ảnh đã làm mờ mặt NĐ 13): Hai học sinh xô đẩy mạnh gần khu vực ghế đá sân chơi, cần giáo viên trực ban ra nhắc nhở.',
          clipUrl: '/videos/clips/playground_fight_clip.mp4',
          thumbnailUrl: '/videos/snapshots/playground_fight_peak.jpg',
          status: 'NEW',
          occurredAt: new Date(now - 18 * 60 * 1000),
        },
        {
          schoolId,
          cameraId: cam1A1.id,
          classId: cam1A1.classId,
          eventType: 'FALL_DETECTED',
          severity: 'MEDIUM',
          stage1Score: 0.81,
          peakArmSpeed: 1.95,
          maxPairIou: 0.11,
          trackIds: [4],
          stage2Verified: true,
          stage2Category: 'FALL',
          stage2Reason:
            'Tầng 2 (Gemini Vision): Một học sinh vấp nhẹ gần cửa lớp 1A1 và đã tự đứng dậy ngay; đề xuất GVCN kiểm tra đầu gối của bé.',
          clipUrl: 'demo://clips/event_02_1a1_fall.mp4',
          status: 'NEW',
          occurredAt: new Date(now - 65 * 60 * 1000),
        },
        {
          schoolId,
          cameraId: cam5A1.id,
          classId: cam5A1.classId,
          eventType: 'FIGHT_SUSPECTED',
          severity: 'LOW',
          stage1Score: 0.64,
          peakArmSpeed: 2.55,
          maxPairIou: 0.14,
          trackIds: [7, 8],
          stage2Verified: false,
          stage2Category: 'PLAYFUL',
          stage2Reason:
            'Tầng 2 nhận định hai học sinh lớp 5A1 đập tay ăn mừng giờ ra chơi (không có dấu hiệu bạo lực). Đánh dấu lưu tập Hard Negative.',
          clipUrl: 'demo://clips/event_03_5a1_playful.mp4',
          status: 'FALSE_ALARM',
          reviewedBy: actorUserId ?? null,
          reviewNote: 'Đã xem lại — hai em chỉ đùa vui giờ giải lao.',
          reviewedAt: new Date(now - 120 * 60 * 1000),
          occurredAt: new Date(now - 140 * 60 * 1000),
        },
      ],
    });

    return { seededCameras: createdCameras.length, seededAlerts: 3, existingCount: 0 };
  }
}
