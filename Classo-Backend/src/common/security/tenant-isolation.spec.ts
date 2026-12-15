import { ExecutionContext, ForbiddenException, HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RateLimitGuard } from '../guards/rate-limit.guard';
import { RolesGuard } from '../guards/roles.guard';
import { AuditService } from '../../modules/audit/audit.service';
import { ChatService } from '../../modules/chat/chat.service';
import { LearningService } from '../../modules/learning/learning.service';
import { LeaveRequestsService } from '../../modules/leave-requests/leave-requests.service';
import { NotificationsService } from '../../modules/notifications/notifications.service';
import { NotificationTargetScope } from '../../modules/notifications/dto/create-notification.dto';

/**
 * Sprint 15 — Security Audit, Multi-Tenant Isolation & Decree 13/2023 Child Privacy Test Suite
 *
 * Kiểm chứng độc lập các lớp bảo mật cốt lõi:
 * 1. Multi-tenant isolation: school-A tuyệt đối không đọc/sửa/xóa được dữ liệu của school-B.
 * 2. Child Privacy (Nghị định 13/2023/NĐ-CP): Phụ huynh chỉ thao tác con mình; bên thứ 3 bị chặn khỏi Chat 1-1.
 * 3. RBAC RolesGuard & Brute-force RateLimitGuard (429 Too Many Requests).
 */
describe('Security Audit & Multi-Tenant Isolation Suite', () => {
  describe('RateLimitGuard (Brute-force & DoS protection)', () => {
    it('allows requests within threshold and blocks with 429 Too Many Requests once exceeded', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue({ limit: 3, windowMs: 60_000 }),
      } as unknown as Reflector;
      const guard = new RateLimitGuard(reflector);

      const headers: Record<string, string> = {};
      const ctx = {
        getType: () => 'http',
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({
            method: 'POST',
            url: '/api/v1/auth/login',
            route: { path: '/auth/login' },
            ip: '203.0.113.10',
            headers: {},
          }),
          getResponse: () => ({
            setHeader: (k: string, v: string) => {
              headers[k] = v;
            },
          }),
        }),
      } as unknown as ExecutionContext;

      expect(guard.canActivate(ctx)).toBe(true);
      expect(guard.canActivate(ctx)).toBe(true);
      expect(guard.canActivate(ctx)).toBe(true);
      expect(headers['X-RateLimit-Remaining']).toBe('0');

      try {
        guard.canActivate(ctx);
        fail('Expected 429 HttpException');
      } catch (err) {
        expect(err).toBeInstanceOf(HttpException);
        expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
        expect(headers['Retry-After']).toBeDefined();
      }
    });
  });

  describe('RolesGuard (Strict RBAC)', () => {
    it('denies PARENT or STUDENT from accessing SCHOOL_ADMIN endpoints', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([Role.SCHOOL_ADMIN]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      const parentCtx = {
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({
            user: { userId: 'parent-1', schoolId: 'school-A', role: Role.PARENT },
          }),
        }),
      } as unknown as ExecutionContext;

      expect(() => guard.canActivate(parentCtx)).toThrow(ForbiddenException);
    });
  });

  describe('Cross-Tenant Isolation (school-A vs school-B)', () => {
    it('AuditService strictly scopes audit log queries by caller schoolId', async () => {
      const prismaMock: any = {
        auditLog: {
          findMany: jest.fn().mockResolvedValue([]),
          count: jest.fn().mockResolvedValue(0),
        },
      };
      const auditService = new AuditService(prismaMock);

      await auditService.findAll('school-A', { page: 1, limit: 20 });

      expect(prismaMock.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ schoolId: 'school-A' }),
        }),
      );
      expect(prismaMock.auditLog.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ schoolId: 'school-A' }),
        }),
      );
    });

    it('LearningService blocks cross-tenant homework deletion and unscoped exam deletion', async () => {
      const prismaMock: any = {
        homework: {
          findFirst: jest.fn().mockResolvedValue(null),
          delete: jest.fn(),
        },
        examSchedule: {
          findFirst: jest.fn().mockResolvedValue(null),
          delete: jest.fn(),
        },
      };
      const learningService = new LearningService(prismaMock);

      await expect(
        learningService.deleteHomework(
          { userId: 'admin-A', schoolId: 'school-A', role: Role.SCHOOL_ADMIN },
          'hw-belonging-to-school-B',
        ),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.homework.findFirst).toHaveBeenCalledWith({
        where: { id: 'hw-belonging-to-school-B', schoolId: 'school-A' },
      });
      expect(prismaMock.homework.delete).not.toHaveBeenCalled();

      await expect(
        learningService.deleteExam('school-A', 'exam-belonging-to-school-B'),
      ).rejects.toThrow(NotFoundException);
    });

    it('LeaveRequestsService blocks Parent from submitting leave for a student in another school or unrelated child (Decree 13/2023)', async () => {
      const prismaMock: any = {
        parentStudentRelation: {
          findFirst: jest.fn().mockResolvedValue(null),
        },
      };
      const auditMock: any = { log: jest.fn() };
      const realtimeMock: any = { emitToUser: jest.fn(), emitToSchool: jest.fn() };
      const leaveService = new LeaveRequestsService(prismaMock, auditMock, realtimeMock);

      await expect(
        leaveService.submit(
          {
            userId: 'parent-A',
            schoolId: 'school-A',
            role: Role.PARENT,
            phone: '0900000099',
            fullName: 'Parent A',
          },
          {
            studentId: 'student-other-family-or-school-B',
            fromDate: '2026-12-20',
            toDate: '2026-12-20',
            reason: 'Test unauthorized submission',
          },
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('ChatService blocks third-party users from reading or sending in a private 1-1 DM room', async () => {
      const prismaMock: any = {
        notification: { findMany: jest.fn(), create: jest.fn() },
        user: { findFirst: jest.fn() },
      };
      const realtimeMock: any = { emitToChatRoom: jest.fn(), emitToUser: jest.fn() };
      const chatService = new ChatService(prismaMock, realtimeMock);

      await expect(
        chatService.getMessages(
          { userId: 'intruder-user', schoolId: 'school-A', role: Role.PARENT },
          'dm:teacher-1_parent-1',
        ),
      ).rejects.toThrow(ForbiddenException);

      await expect(
        chatService.sendMessage(
          { userId: 'intruder-user', schoolId: 'school-A', role: Role.STUDENT },
          'dm:teacher-1_parent-1',
          { content: 'Attempting unauthorized DM injection' },
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('NotificationsService never exposes CHAT_MESSAGE or FEED_POST records in inbox and blocks STUDENT from broadcasting', async () => {
      const prismaMock: any = {
        notification: { findMany: jest.fn().mockResolvedValue([]) },
        student: { findFirst: jest.fn().mockResolvedValue({ id: 'stu-1' }) },
        classStudent: { findMany: jest.fn().mockResolvedValue([]) },
      };
      const auditMock: any = { log: jest.fn() };
      const realtimeMock: any = { emitToSchool: jest.fn(), emitToClass: jest.fn(), emitToUser: jest.fn() };
      const queueMock: any = { add: jest.fn() };
      const notificationsService = new NotificationsService(
        prismaMock,
        auditMock,
        realtimeMock,
        queueMock,
      );

      await expect(
        notificationsService.create(
          { userId: 'student-1', schoolId: 'school-A', role: Role.STUDENT },
          {
            title: 'Unauthorized broadcast',
            content: 'Should be rejected',
            targetScope: NotificationTargetScope.ALL_SCHOOL,
          },
        ),
      ).rejects.toThrow(ForbiddenException);

      const blockedCat = await notificationsService.getInbox(
        { userId: 'student-1', schoolId: 'school-A', role: Role.STUDENT },
        { category: 'CHAT_MESSAGE' },
      );
      expect(blockedCat.items).toEqual([]);
      expect(prismaMock.notification.findMany).not.toHaveBeenCalled();
    });
  });
});
