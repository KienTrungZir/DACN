import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { z } from 'zod';

/** Chuẩn hóa chuỗi ngày sinh từ Excel (Date, YYYY-MM-DD, DD/MM/YYYY) về ISO YYYY-MM-DD */
export function normalizeExcelDate(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }

  const str = String(raw).trim();
  // YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(str);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (!Number.isNaN(dt.getTime()) && dt.getUTCMonth() === Number(m) - 1) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const vnMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
  if (vnMatch) {
    const [, d, m, y] = vnMatch;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (!Number.isNaN(dt.getTime()) && dt.getUTCMonth() === Number(m) - 1) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }

  return null;
}

export function normalizeGender(raw: unknown): 'Nam' | 'Nữ' | 'Khác' | null {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'nam' || s === 'm' || s === 'male') return 'Nam';
  if (s === 'nữ' || s === 'nu' || s === 'f' || s === 'female') return 'Nữ';
  if (s === 'khác' || s === 'khac' || s === 'other') return 'Khác';
  return null;
}

export const StudentImportRowSchema = z.object({
  studentCode: z
    .string()
    .trim()
    .min(2, 'Mã học sinh phải có ít nhất 2 ký tự')
    .max(32, 'Mã học sinh tối đa 32 ký tự'),
  fullName: z.string().trim().min(2, 'Họ và tên học sinh không hợp lệ'),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh phải đúng định dạng YYYY-MM-DD hoặc DD/MM/YYYY'),
  gender: z.enum(['Nam', 'Nữ', 'Khác'], {
    message: 'Giới tính chỉ nhận Nam, Nữ hoặc Khác',
  }),
  className: z.string().trim().optional().default(''),
  address: z.string().trim().optional().default(''),
  parentFullName: z.string().trim().optional().default(''),
  parentPhone: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => !v || /^0\d{8,10}$/.test(v), {
      message: 'SĐT phụ huynh phải bắt đầu bằng 0 và gồm 9-11 chữ số',
    }),
  parentRelationship: z.string().trim().optional().default('Phụ huynh'),
});

export type ValidatedStudentImportRow = z.infer<typeof StudentImportRowSchema> & {
  classId?: string | null;
};

export interface ImportPreviewRowResult {
  rowNumber: number;
  data: {
    studentCode: string;
    fullName: string;
    dateOfBirth: string;
    gender: string;
    className: string;
    classId: string | null;
    address: string;
    parentFullName: string;
    parentPhone: string;
    parentRelationship: string;
  };
  status: 'VALID' | 'ERROR';
  errors: string[];
}

export class ImportStudentRowDto {
  @ApiProperty({ example: 'HS2026-101' })
  @IsNotEmpty()
  @IsString()
  studentCode: string;

  @ApiProperty({ example: 'Nguyễn Văn Minh' })
  @IsNotEmpty()
  @IsString()
  fullName: string;

  @ApiProperty({ example: '2011-05-12' })
  @IsNotEmpty()
  @IsString()
  dateOfBirth: string;

  @ApiProperty({ example: 'Nam' })
  @IsNotEmpty()
  @IsString()
  gender: string;

  @ApiPropertyOptional({ example: '10A1' })
  @IsOptional()
  @IsString()
  className?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('all')
  classId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentFullName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentRelationship?: string;
}

export class CommitImportStudentsDto {
  @ApiPropertyOptional({ description: 'ID niên khóa áp dụng nếu map theo tên lớp' })
  @IsOptional()
  @IsUUID('all')
  academicYearId?: string;

  @ApiProperty({ type: [ImportStudentRowDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Danh sách import phải có ít nhất 1 học sinh' })
  @ValidateNested({ each: true })
  @Type(() => ImportStudentRowDto)
  rows: ImportStudentRowDto[];

  @ApiPropertyOptional({ default: true, description: 'Bỏ qua mã học sinh đã tồn tại thay vì báo lỗi' })
  @IsOptional()
  @IsBoolean()
  skipDuplicates?: boolean;
}
