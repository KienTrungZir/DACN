import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { MealsService } from './meals.service';

describe('MealsService (Cutoff 08:00 & ABAC)', () => {
  const mockAudit = { log: jest.fn().mockResolvedValue(undefined) } as any;
  const mockGateway = { emitToSchool: jest.fn() } as any;

  it('tự động khóa báo cắt cơm ngày hôm nay sau 08:00 sáng giờ VN (400)', () => {
    const service = new MealsService({} as any, mockAudit, mockGateway);
    // 08:05 VN = 01:05 UTC
    const afterCutoff = new Date('2026-12-25T01:05:00.000Z');
    expect(() => service.assertCutAllowed('2026-12-25', afterCutoff)).toThrow(BadRequestException);

    // 07:45 VN = 00:45 UTC -> allowed!
    const beforeCutoff = new Date('2026-12-25T00:45:00.000Z');
    expect(() => service.assertCutAllowed('2026-12-25', beforeCutoff)).not.toThrow();

    // Tomorrow is always allowed even after 08:00 today
    expect(() => service.assertCutAllowed('2026-12-26', afterCutoff)).not.toThrow();
  });

  it('chặn phụ huynh báo cắt cơm cho học sinh không phải con mình (ABAC 403)', async () => {
    const prisma: any = {
      parentStudentRelation: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const service = new MealsService(prisma, mockAudit, mockGateway);
    await expect(
      service.requestMealCut(
        { userId: 'parent-A', schoolId: 'school-1', role: Role.PARENT, phone: '0900', fullName: 'A' },
        { studentId: 'stu-B', mealDate: '2026-12-26' },
        new Date('2026-12-25T00:30:00.000Z'),
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
