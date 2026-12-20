import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CamerasService, CLASSO_VISION_DEFAULT_SECRET } from './cameras.service';

describe('CamerasService (RBAC, Schedule Privacy NĐ 13/2023 & 2-Stage AI Alerts)', () => {
  it('blocks STUDENT from listing cameras or opening a camera stream (403 Forbidden)', async () => {
    const service = new CamerasService({} as any, { log: jest.fn() } as any);
    const studentUser = {
      userId: 'stu-1',
      schoolId: 'school-kd',
      role: Role.STUDENT,
      phone: '0900000005',
      fullName: 'Trần Minh Khang',
    };

    await expect(service.listCameras(studentUser)).rejects.toThrow(ForbiddenException);
    await expect(service.createAccessSession(studentUser, 'cam-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('enforces ParentViewSchedule (blocks nap-time & weekend, allows school hours)', () => {
    const service = new CamerasService({} as any, { log: jest.fn() } as any);
    const schedule = {
      allowedDays: [2, 3, 4, 5, 6],
      windows: [
        { start: '07:30', end: '11:00' },
        { start: '14:00', end: '16:15' },
      ],
      hideDuringNapTime: true,
    };

    // Thứ Tư 09:00 giờ VN (02:00 UTC) -> ĐƯỢC PHÉP
    expect(service.isWithinParentSchedule(schedule, new Date('2026-12-16T02:00:00Z')).allowed).toBe(
      true,
    );
    // Thứ Tư 12:30 giờ VN (05:30 UTC - giờ ngủ trưa bán trú) -> TỰ ĐỘNG KHÓA
    expect(service.isWithinParentSchedule(schedule, new Date('2026-12-16T05:30:00Z')).allowed).toBe(
      false,
    );
    // Chủ Nhật 09:00 giờ VN (02:00 UTC) -> TỰ ĐỘNG KHÓA
    expect(service.isWithinParentSchedule(schedule, new Date('2026-12-20T02:00:00Z')).allowed).toBe(
      false,
    );
  });

  it('blocks PARENT from viewing a classroom camera that does not belong to their child', async () => {
    const prismaMock: any = {
      classroomCamera: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'cam-3a1',
          schoolId: 'school-kd',
          classId: 'class-3a1',
          name: 'Camera Lớp 3A1',
          parentViewEnabled: true,
          class: { id: 'class-3a1', name: '3A1', gradeLevel: 3 },
        }),
      },
      parentStudentRelation: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    const service = new CamerasService(prismaMock, { log: jest.fn() } as any);

    await expect(
      service.createAccessSession(
        {
          userId: 'parent-1',
          schoolId: 'school-kd',
          role: Role.PARENT,
          phone: '0900000004',
          fullName: 'Trần Văn Minh',
        },
        'cam-3a1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects invalid X-Vision-Secret on AI webhook and logs + emits Socket.io on valid AI event', async () => {
    const emitMock = jest.fn();
    const toMock = jest.fn().mockReturnValue({ emit: emitMock });
    const auditMock: any = { log: jest.fn().mockResolvedValue(undefined) };
    const prismaMock: any = {
      classroomCamera: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'cam-playground',
          schoolId: 'school-kd',
          classId: null,
          name: 'Camera Sân chơi',
          class: null,
        }),
      },
      cameraAlertEvent: {
        create: jest.fn().mockResolvedValue({
          id: 'alert-1',
          schoolId: 'school-kd',
          cameraId: 'cam-playground',
          eventType: 'FIGHT_SUSPECTED',
          severity: 'HIGH',
          peakArmSpeed: 3.4,
          stage2Verified: true,
          stage2Category: 'PUSHING',
          stage2Reason: 'Xô đẩy gần sân chơi',
          occurredAt: new Date(),
        }),
      },
    };

    const service = new CamerasService(prismaMock, auditMock, {
      server: { to: toMock },
    } as any);

    await expect(
      service.ingestAiEvent({ cameraId: 'cam-playground' }, 'wrong-secret'),
    ).rejects.toThrow(UnauthorizedException);

    const created = await service.ingestAiEvent(
      {
        cameraId: 'cam-playground',
        eventType: 'FIGHT_SUSPECTED',
        severity: 'HIGH',
        peakArmSpeed: 3.4,
        stage2Verified: true,
        stage2Category: 'PUSHING',
      },
      CLASSO_VISION_DEFAULT_SECRET,
    );

    expect(created.id).toBe('alert-1');
    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CAMERA_AI_ALERT', schoolId: 'school-kd' }),
    );
    expect(toMock).toHaveBeenCalledWith('school:school-kd');
    expect(emitMock).toHaveBeenCalledWith(
      'camera:alert',
      expect.objectContaining({ id: 'alert-1', severity: 'HIGH' }),
    );
  });
});
