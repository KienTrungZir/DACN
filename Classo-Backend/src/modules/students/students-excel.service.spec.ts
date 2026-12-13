import * as ExcelJS from 'exceljs';
import {
  normalizeExcelDate,
  normalizeGender,
  StudentImportRowSchema,
} from './dto/import-students.dto';
import { StudentsExcelService } from './students-excel.service';

describe('StudentsExcelService & Validation', () => {
  const mockPrisma: any = {
    student: { findMany: jest.fn().mockResolvedValue([{ studentCode: 'HS2026-001' }]) },
    class: { findMany: jest.fn().mockResolvedValue([{ id: 'cls-10a1', name: '10A1' }]) },
  };
  const mockStudentsService: any = {
    findAll: jest.fn().mockResolvedValue([
      {
        studentCode: 'HS2026-001',
        fullName: 'Trần Văn C',
        dateOfBirth: new Date('2011-05-15'),
        gender: 'Nam',
        currentClass: { name: '10A1' },
        address: 'Ba Đình, Hà Nội',
        parents: [{ fullName: 'Trần Văn B', relationship: 'Bố', phone: '0900000004' }],
        status: 'STUDYING',
      },
    ]),
  };
  const mockAuditService: any = { log: jest.fn().mockResolvedValue({}) };
  const mockQueue: any = { add: jest.fn(), getJob: jest.fn() };

  const service = new StudentsExcelService(
    mockPrisma,
    mockStudentsService,
    mockAuditService,
    mockQueue,
  );

  it('normalizes Vietnamese and ISO date strings', () => {
    expect(normalizeExcelDate('15/05/2011')).toBe('2011-05-15');
    expect(normalizeExcelDate('2011-08-20')).toBe('2011-08-20');
    expect(normalizeExcelDate('31/02/2011')).toBeNull();
  });

  it('normalizes gender variants', () => {
    expect(normalizeGender('nam')).toBe('Nam');
    expect(normalizeGender('Nữ')).toBe('Nữ');
    expect(normalizeGender('invalid')).toBeNull();
  });

  it('validates a student row via Zod schema', () => {
    const valid = StudentImportRowSchema.safeParse({
      studentCode: 'HS2026-105',
      fullName: 'Lê Minh Anh',
      dateOfBirth: '2011-09-01',
      gender: 'Nữ',
      className: '10A1',
      parentPhone: '0912345678',
    });
    expect(valid.success).toBe(true);
  });

  it('builds a valid xlsx template and parses & highlights errors', async () => {
    const templateBuffer = await service.buildTemplateBuffer();
    expect(templateBuffer.byteLength).toBeGreaterThan(1000);

    // Build custom workbook with 1 valid row and 1 duplicate/invalid class row
    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet('Sheet1');
    sheet.addRow(['STT', 'Mã HS', 'Họ tên', 'Ngày sinh', 'Giới tính', 'Lớp', 'Địa chỉ', 'PH', 'SĐT', 'Quan hệ']);
    sheet.addRow([1, 'HS2026-200', 'Nguyễn Thảo My', '12/04/2011', 'Nữ', '10A1', 'Hà Nội', 'Nguyễn Văn A', '0912345678', 'Bố']);
    sheet.addRow([2, 'HS2026-001', 'Trùng Mã', '12/04/2011', 'Nam', '10A9', 'Hà Nội', 'Trần B', '123', 'Bố']);

    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    const preview = await service.parseAndValidateExcel('school-1', buf);

    expect(preview.totalRows).toBe(2);
    expect(preview.validCount).toBe(1);
    expect(preview.errorCount).toBe(1);
    expect(preview.rows[0].status).toBe('VALID');
    expect(preview.rows[1].status).toBe('ERROR');
    expect(preview.rows[1].errors.length).toBeGreaterThanOrEqual(2);
  });

  it('exports students workbook and records EXPORT_STUDENTS audit log', async () => {
    const out = await service.exportStudentsWorkbook('school-1', 'user-admin', {}, '127.0.0.1');
    expect(out.byteLength).toBeGreaterThan(1000);
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        schoolId: 'school-1',
        userId: 'user-admin',
        action: 'EXPORT_STUDENTS',
      }),
    );
  });
});
