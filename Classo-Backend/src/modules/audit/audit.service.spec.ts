import { AuditService } from './audit.service';

describe('AuditService', () => {
  it('queries paginated audit logs strictly scoped to schoolId', async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'log-1',
        action: 'UPDATE_GRADE',
        entityName: 'GradeEntry',
        entityId: 'entry-1',
        oldValue: { score: 7.5 },
        newValue: { score: 8.5, reason: 'Phúc khảo' },
        ipAddress: '127.0.0.1',
        createdAt: new Date('2026-12-07T01:00:00Z'),
        user: { id: 'u1', fullName: 'Nguyễn Văn A', phone: '0900000003' },
      },
    ]);
    const count = jest.fn().mockResolvedValue(1);
    const service = new AuditService({ auditLog: { findMany, count } } as any);

    const res = await service.findAll('school-1', { action: 'UPDATE_GRADE', page: 1, limit: 10 });

    expect(count).toHaveBeenCalledWith({
      where: { schoolId: 'school-1', action: 'UPDATE_GRADE' },
    });
    expect(res.items).toHaveLength(1);
    expect(res.items[0].actor.fullName).toBe('Nguyễn Văn A');
    expect(res.pagination.totalPages).toBe(1);
  });
});
