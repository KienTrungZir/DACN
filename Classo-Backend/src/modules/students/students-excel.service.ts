import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import * as argon2 from 'argon2';
import { Queue } from 'bullmq';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  CommitImportStudentsDto,
  ImportPreviewRowResult,
  normalizeExcelDate,
  normalizeGender,
  StudentImportRowSchema,
  ValidatedStudentImportRow,
} from './dto/import-students.dto';
import { StudentsService } from './students.service';

export const STUDENT_IMPORT_QUEUE = 'student-import';
const BULK_ASYNC_THRESHOLD = 100;

@Injectable()
export class StudentsExcelService {
  private readonly logger = new Logger(StudentsExcelService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly studentsService: StudentsService,
    private readonly auditService: AuditService,
    @InjectQueue(STUDENT_IMPORT_QUEUE) private readonly importQueue: Queue,
  ) {}

  /** Tạo file Excel mẫu chuẩn Bộ GD&ĐT cho BGH tải về nhập liệu */
  async buildTemplateBuffer(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Classo Smart School Platform';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Danh_sach_hoc_sinh', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    sheet.columns = [
      { header: 'STT', key: 'stt', width: 8 },
      { header: 'Mã học sinh (*)', key: 'studentCode', width: 18 },
      { header: 'Họ và tên (*)', key: 'fullName', width: 28 },
      { header: 'Ngày sinh (*)', key: 'dateOfBirth', width: 18 },
      { header: 'Giới tính (*)', key: 'gender', width: 14 },
      { header: 'Tên lớp', key: 'className', width: 14 },
      { header: 'Địa chỉ', key: 'address', width: 32 },
      { header: 'Họ tên phụ huynh', key: 'parentFullName', width: 26 },
      { header: 'SĐT phụ huynh', key: 'parentPhone', width: 18 },
      { header: 'Quan hệ', key: 'parentRelationship', width: 16 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 28;

    sheet.addRow({
      stt: 1,
      studentCode: 'HS2026-101',
      fullName: 'Nguyễn Minh Khôi',
      dateOfBirth: '15/05/2011',
      gender: 'Nam',
      className: '10A1',
      address: 'Số 12 Hoàng Hoa Thám, Ba Đình, Hà Nội',
      parentFullName: 'Nguyễn Văn Hùng',
      parentPhone: '0912345601',
      parentRelationship: 'Bố',
    });

    sheet.addRow({
      stt: 2,
      studentCode: 'HS2026-102',
      fullName: 'Phạm Thảo Vy',
      dateOfBirth: '20/08/2011',
      gender: 'Nữ',
      className: '10A2',
      address: 'Quận Tây Hồ, Hà Nội',
      parentFullName: 'Lê Thị Hoa',
      parentPhone: '0912345602',
      parentRelationship: 'Mẹ',
    });

    const guide = workbook.addWorksheet('Huong_dan');
    guide.columns = [
      { header: 'Cột dữ liệu', key: 'col', width: 26 },
      { header: 'Quy tắc nhập liệu chuẩn Classo', key: 'rule', width: 70 },
    ];
    guide.getRow(1).font = { bold: true };
    guide.addRows([
      { col: 'Mã học sinh (*)', rule: 'Bắt buộc, duy nhất trong toàn trường (VD: HS2026-101).' },
      { col: 'Họ và tên (*)', rule: 'Bắt buộc, viết đầy đủ có dấu.' },
      { col: 'Ngày sinh (*)', rule: 'Định dạng DD/MM/YYYY (15/05/2011) hoặc YYYY-MM-DD (2011-05-15).' },
      { col: 'Giới tính (*)', rule: 'Chỉ nhập: Nam, Nữ hoặc Khác.' },
      { col: 'Tên lớp', rule: 'Khớp với tên lớp đã tạo trong niên khóa hiện tại (VD: 10A1, 10A2).' },
      { col: 'SĐT phụ huynh', rule: 'Bắt đầu bằng số 0, gồm 9-11 chữ số. Hệ thống tự tạo tài khoản nếu chưa có.' },
    ]);

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  /** Đọc và kiểm tra tính hợp lệ từng dòng của file Excel trước khi ghi DB */
  async parseAndValidateExcel(
    schoolId: string,
    fileBuffer: Buffer,
    academicYearId?: string,
  ) {
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('File Excel tải lên bị rỗng');
    }

    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(fileBuffer as any);
    } catch {
      throw new BadRequestException('Không thể đọc file Excel. Vui lòng sử dụng đúng định dạng .xlsx');
    }

    const sheet = workbook.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      throw new BadRequestException('File Excel không có dữ liệu học sinh');
    }

    const [existingStudents, schoolClasses] = await Promise.all([
      this.prisma.student.findMany({
        where: { schoolId },
        select: { studentCode: true },
      }),
      this.prisma.class.findMany({
        where: {
          schoolId,
          ...(academicYearId ? { academicYearId } : { academicYear: { isCurrent: true } }),
        },
        select: { id: true, name: true },
      }),
    ]);

    const existingCodeSet = new Set(existingStudents.map((s) => s.studentCode.toUpperCase()));
    const classByName = new Map(schoolClasses.map((c) => [c.name.trim().toUpperCase(), c.id]));
    const seenCodesInFile = new Map<string, number>();

    const previewRows: ImportPreviewRowResult[] = [];

    for (let rowIdx = 2; rowIdx <= sheet.rowCount; rowIdx++) {
      const row = sheet.getRow(rowIdx);
      const cellStr = (col: number) => {
        const val = row.getCell(col).value;
        if (val === null || val === undefined) return '';
        if (typeof val === 'object' && 'text' in val) return String((val as any).text).trim();
        if (typeof val === 'object' && 'result' in val) return String((val as any).result ?? '').trim();
        return String(val).trim();
      };

      const rawStudentCode = cellStr(2).toUpperCase();
      const rawFullName = cellStr(3);
      const rawDob = row.getCell(4).value;
      const rawGender = cellStr(5);
      const rawClassName = cellStr(6);
      const rawAddress = cellStr(7);
      const rawParentName = cellStr(8);
      const rawParentPhone = cellStr(9).replace(/\s+/g, '');
      const rawRelationship = cellStr(10) || 'Phụ huynh';

      // Bỏ qua dòng hoàn toàn trống cuối sheet
      if (!rawStudentCode && !rawFullName && !rawDob && !rawClassName) {
        continue;
      }

      const normalizedDob = normalizeExcelDate(rawDob);
      const normalizedGender = normalizeGender(rawGender);
      const errors: string[] = [];

      const parsed = StudentImportRowSchema.safeParse({
        studentCode: rawStudentCode,
        fullName: rawFullName,
        dateOfBirth: normalizedDob ?? '',
        gender: normalizedGender ?? rawGender,
        className: rawClassName,
        address: rawAddress,
        parentFullName: rawParentName,
        parentPhone: rawParentPhone,
        parentRelationship: rawRelationship,
      });

      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push(issue.message);
        }
      }

      if (rawStudentCode) {
        if (existingCodeSet.has(rawStudentCode)) {
          errors.push(`Mã học sinh ${rawStudentCode} đã tồn tại trong trường`);
        }
        const firstLine = seenCodesInFile.get(rawStudentCode);
        if (firstLine !== undefined) {
          errors.push(`Mã học sinh ${rawStudentCode} bị trùng với dòng ${firstLine} trong file`);
        } else {
          seenCodesInFile.set(rawStudentCode, rowIdx);
        }
      }

      let resolvedClassId: string | null = null;
      if (rawClassName) {
        const matched = classByName.get(rawClassName.toUpperCase());
        if (!matched) {
          errors.push(`Lớp "${rawClassName}" chưa tồn tại trong niên khóa hiện tại`);
        } else {
          resolvedClassId = matched;
        }
      }

      previewRows.push({
        rowNumber: rowIdx,
        data: {
          studentCode: rawStudentCode,
          fullName: rawFullName,
          dateOfBirth: normalizedDob ?? String(rawDob ?? '').trim(),
          gender: normalizedGender ?? rawGender,
          className: rawClassName,
          classId: resolvedClassId,
          address: rawAddress,
          parentFullName: rawParentName,
          parentPhone: rawParentPhone,
          parentRelationship: rawRelationship,
        },
        status: errors.length === 0 ? 'VALID' : 'ERROR',
        errors,
      });
    }

    const validCount = previewRows.filter((r) => r.status === 'VALID').length;
    return {
      totalRows: previewRows.length,
      validCount,
      errorCount: previewRows.length - validCount,
      rows: previewRows,
    };
  }

  /** Điều phối Import: batch nhỏ xử lý ngay, batch lớn (>100 HS) đẩy vào Redis BullMQ */
  async dispatchImport(
    schoolId: string,
    userId: string,
    dto: CommitImportStudentsDto,
    ipAddress?: string,
  ) {
    const validatedRows = await this.validateCommitPayload(schoolId, dto);

    if (validatedRows.length > BULK_ASYNC_THRESHOLD) {
      try {
        const job = await this.importQueue.add(
          'import-students',
          {
            schoolId,
            userId,
            rows: validatedRows,
            skipDuplicates: dto.skipDuplicates ?? true,
            ipAddress,
          },
          { removeOnComplete: { age: 3600 }, removeOnFail: { age: 3600 } },
        );

        await this.auditService.log({
          schoolId,
          userId,
          action: 'IMPORT_STUDENTS_QUEUED',
          entityName: 'Student',
          newValue: { jobId: job.id, totalRows: validatedRows.length },
          ipAddress,
        });

        return {
          queued: true,
          jobId: String(job.id),
          totalRows: validatedRows.length,
          message: `Đã đưa ${validatedRows.length} học sinh vào hàng đợi xử lý nền BullMQ`,
        };
      } catch (err) {
        this.logger.warn(`BullMQ unavailable, falling back to sync batch import: ${(err as Error).message}`);
      }
    }

    const result = await this.executeBatchImport(
      schoolId,
      userId,
      validatedRows,
      dto.skipDuplicates ?? true,
      ipAddress,
    );

    return {
      queued: false,
      ...result,
      message: `Import hoàn tất: ${result.imported} thành công, ${result.skipped} bỏ qua`,
    };
  }

  async getImportJobStatus(schoolId: string, jobId: string) {
    const job = await this.importQueue.getJob(jobId);
    if (!job || job.data?.schoolId !== schoolId) {
      throw new BadRequestException('Không tìm thấy tiến trình Import');
    }
    const state = await job.getState();
    return {
      jobId: String(job.id),
      state,
      progress: job.progress ?? 0,
      result: job.returnvalue ?? null,
      failedReason: job.failedReason ?? null,
    };
  }

  /** Thực thi ghi danh sách học sinh theo từng chunk trong Transaction */
  async executeBatchImport(
    schoolId: string,
    userId: string,
    rows: ValidatedStudentImportRow[],
    skipDuplicates: boolean,
    ipAddress?: string,
    onProgress?: (percent: number) => Promise<void>,
  ) {
    const defaultPasswordHash = await argon2.hash('Password@123');
    const existingCodes = new Set(
      (
        await this.prisma.student.findMany({
          where: {
            schoolId,
            studentCode: { in: rows.map((r) => r.studentCode) },
          },
          select: { studentCode: true },
        })
      ).map((s) => s.studentCode.toUpperCase()),
    );

    let imported = 0;
    let skipped = 0;
    const errors: Array<{ studentCode: string; reason: string }> = [];

    const CHUNK_SIZE = 50;
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);

      await this.prisma.$transaction(async (tx) => {
        for (const item of chunk) {
          const codeUpper = item.studentCode.toUpperCase();
          if (existingCodes.has(codeUpper)) {
            if (skipDuplicates) {
              skipped++;
              continue;
            }
            errors.push({ studentCode: codeUpper, reason: 'Mã học sinh đã tồn tại' });
            continue;
          }

          await this.studentsService.createInTransaction(
            tx,
            schoolId,
            {
              studentCode: codeUpper,
              fullName: item.fullName,
              dateOfBirth: item.dateOfBirth,
              gender: item.gender,
              address: item.address || undefined,
              classId: item.classId || undefined,
              parentFullName: item.parentFullName || undefined,
              parentPhone: item.parentPhone || undefined,
              parentRelationship: item.parentRelationship || undefined,
            },
            defaultPasswordHash,
          );
          existingCodes.add(codeUpper);
          imported++;
        }
      });

      if (onProgress) {
        const pct = Math.min(100, Math.round(((i + chunk.length) / rows.length) * 100));
        await onProgress(pct);
      }
    }

    await this.auditService.log({
      schoolId,
      userId,
      action: 'IMPORT_STUDENTS',
      entityName: 'Student',
      newValue: { imported, skipped, errorCount: errors.length },
      ipAddress,
    });

    return { imported, skipped, errors };
  }

  /** Xuất danh sách học sinh ra file Excel + ghi Audit Log theo Nghị định 13/2023/NĐ-CP */
  async exportStudentsWorkbook(
    schoolId: string,
    userId: string,
    filters: { classId?: string; search?: string },
    ipAddress?: string,
  ): Promise<Buffer> {
    const students = await this.studentsService.findAll(schoolId, filters.classId, filters.search);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Classo Smart School Platform';

    const sheet = workbook.addWorksheet('Danh_sach_hoc_sinh', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    sheet.columns = [
      { header: 'STT', key: 'stt', width: 7 },
      { header: 'Mã học sinh', key: 'studentCode', width: 16 },
      { header: 'Họ và tên', key: 'fullName', width: 28 },
      { header: 'Ngày sinh', key: 'dateOfBirth', width: 15 },
      { header: 'Giới tính', key: 'gender', width: 12 },
      { header: 'Lớp', key: 'className', width: 12 },
      { header: 'Địa chỉ', key: 'address', width: 32 },
      { header: 'Phụ huynh liên kết', key: 'parentName', width: 25 },
      { header: 'SĐT phụ huynh', key: 'parentPhone', width: 16 },
      { header: 'Trạng thái', key: 'status', width: 15 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 26;

    students.forEach((s, index) => {
      const primaryParent = s.parents[0];
      const dob = s.dateOfBirth ? new Date(s.dateOfBirth).toISOString().slice(0, 10) : '';
      sheet.addRow({
        stt: index + 1,
        studentCode: s.studentCode,
        fullName: s.fullName,
        dateOfBirth: dob,
        gender: s.gender,
        className: s.currentClass?.name ?? 'Chưa xếp lớp',
        address: s.address ?? '',
        parentName: primaryParent ? `${primaryParent.fullName} (${primaryParent.relationship})` : '',
        parentPhone: primaryParent?.phone ?? '',
        status: s.status === 'STUDYING' ? 'Đang học' : s.status,
      });
    });

    await this.auditService.log({
      schoolId,
      userId,
      action: 'EXPORT_STUDENTS',
      entityName: 'Student',
      newValue: {
        exportedCount: students.length,
        classId: filters.classId ?? null,
        search: filters.search ?? null,
      },
      ipAddress,
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private async validateCommitPayload(
    schoolId: string,
    dto: CommitImportStudentsDto,
  ): Promise<ValidatedStudentImportRow[]> {
    const classes = await this.prisma.class.findMany({
      where: {
        schoolId,
        ...(dto.academicYearId ? { academicYearId: dto.academicYearId } : { academicYear: { isCurrent: true } }),
      },
      select: { id: true, name: true },
    });
    const classByName = new Map(classes.map((c) => [c.name.trim().toUpperCase(), c.id]));
    const validClassIds = new Set(classes.map((c) => c.id));

    const results: ValidatedStudentImportRow[] = [];
    for (let i = 0; i < dto.rows.length; i++) {
      const raw = dto.rows[i];
      const normalizedDob = normalizeExcelDate(raw.dateOfBirth) ?? raw.dateOfBirth;
      const normalizedGender = normalizeGender(raw.gender) ?? raw.gender;

      const parsed = StudentImportRowSchema.safeParse({
        ...raw,
        dateOfBirth: normalizedDob,
        gender: normalizedGender,
      });

      if (!parsed.success) {
        const msg = parsed.error.issues.map((iss) => iss.message).join('; ');
        throw new BadRequestException(`Dòng ${i + 1} (${raw.studentCode || 'N/A'}): ${msg}`);
      }

      let classId = raw.classId ?? null;
      if (classId && !validClassIds.has(classId)) {
        throw new BadRequestException(`Lớp học không thuộc trường hoặc niên khóa hiện tại`);
      }
      if (!classId && parsed.data.className) {
        classId = classByName.get(parsed.data.className.toUpperCase()) ?? null;
        if (!classId) {
          throw new BadRequestException(
            `Dòng ${i + 1}: Lớp "${parsed.data.className}" chưa tồn tại trong trường`,
          );
        }
      }

      results.push({ ...parsed.data, classId });
    }

    return results;
  }
}
