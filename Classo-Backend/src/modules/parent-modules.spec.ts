import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { ConsentsService } from './consents/consents.service';
import { TuitionService } from './tuition/tuition.service';
import { MedicationsService } from './medications/medications.service';

describe('Parent Portal New Modules (Consents, Tuition Webhook, Medications)', () => {
  const mockAudit = { log: jest.fn().mockResolvedValue(undefined) } as any;
  const mockGateway = {
    emitToSchool: jest.fn(),
    emitToUser: jest.fn(),
    emitToClass: jest.fn(),
  } as any;

  it('ConsentsService: chặn phụ huynh ký phiếu đồng ý cho con của phụ huynh khác (ABAC 403)', async () => {
    const prisma: any = {
      parentStudentRelation: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const service = new ConsentsService(prisma, mockAudit, mockGateway);

    await expect(
      service.respond(
        { userId: 'parent-A', schoolId: 'school-1', role: Role.PARENT, phone: '0900000004', fullName: 'Phụ huynh A' },
        'form-1',
        { studentId: 'student-of-B', decision: 'APPROVED' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('TuitionService: từ chối Webhook khi sai secret (401) và chống trùng giao dịch (Idempotent)', async () => {
    const prisma: any = {
      tuitionPayment: { findUnique: jest.fn().mockResolvedValue({ id: 'pay-existing' }) },
    };
    const service = new TuitionService(prisma, mockAudit, mockGateway);

    await expect(
      service.handleBankWebhook('sepay', 'Apikey wrong_secret', {
        content: 'CLS26120001',
        transferAmount: 1500000,
      }),
    ).rejects.toThrow(UnauthorizedException);

    const dupResult = await service.handleBankWebhook(
      'sepay',
      'Apikey classo_sepay_dev_secret_2026',
      {
        referenceCode: 'FT-DUP-001',
        content: 'CK HOC PHI CLS26120001',
        transferAmount: 1500000,
        transferType: 'in',
      },
    );
    expect(dupResult).toEqual({
      matched: true,
      duplicate: true,
      paymentId: 'pay-existing',
    });
  });

  it('MedicationsService: bắt buộc ảnh đơn thuốc và ngày kết thúc >= ngày bắt đầu (400)', async () => {
    const prisma: any = {
      parentStudentRelation: {
        findFirst: jest.fn().mockResolvedValue({
          student: { id: 'stu-1', fullName: 'Bé An', classes: [] },
        }),
      },
    };
    const service = new MedicationsService(prisma, mockAudit, mockGateway);

    await expect(
      service.submit(
        { userId: 'parent-1', schoolId: 'school-1', role: Role.PARENT, phone: '0900000004', fullName: 'Phụ huynh 1' },
        {
          studentId: 'stu-1',
          medicineName: 'Siro ho',
          dosage: '5ml',
          scheduleTimes: ['11:30 - Sau ăn trưa'],
          startDate: '2026-12-25',
          endDate: '2026-12-23',
          prescriptionImageUrl: 'data:image/png;base64,validbase64data',
        },
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.submit(
        { userId: 'parent-1', schoolId: 'school-1', role: Role.PARENT, phone: '0900000004', fullName: 'Phụ huynh 1' },
        {
          studentId: 'stu-1',
          medicineName: 'Siro ho',
          dosage: '5ml',
          scheduleTimes: ['11:30 - Sau ăn trưa'],
          startDate: '2026-12-23',
          endDate: '2026-12-25',
          prescriptionImageUrl: '',
        },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
