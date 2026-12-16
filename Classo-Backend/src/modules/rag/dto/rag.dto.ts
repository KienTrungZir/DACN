import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export const RAG_SOURCE_TYPES = [
  'POLICY_DOC',
  'NOTIFICATION',
  'FEED_POST',
  'TIMETABLE',
  'GRADE_COMMENT',
  'LEAVE_REASON',
] as const;

export const RAG_AUDIENCES = [
  'ALL_SCHOOL',
  'ROLE_ADMIN',
  'ROLE_TEACHER',
  'ROLE_PARENT',
  'ROLE_STUDENT',
  'GRADE',
  'CLASS',
  'STUDENT',
  'USER',
] as const;

export class AskRagDto {
  @ApiProperty({
    description: 'Câu hỏi ngôn ngữ tự nhiên của người dùng',
    example: 'Nghỉ không phép mấy buổi thì bị hạ hạnh kiểm?',
  })
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập câu hỏi.' })
  @MaxLength(1000)
  question: string;

  @ApiPropertyOptional({
    description: 'Số lượng đoạn trích dẫn tối đa đưa vào ngữ cảnh (mặc định 6)',
    default: 6,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  topK?: number;
}

export class CreateRagDocumentDto {
  @ApiProperty({
    description: 'Tiêu đề tài liệu quy chế / hướng dẫn',
    example: 'Nội quy Học sinh THPT Chu Văn An năm học 2026-2027',
  })
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề tài liệu không được để trống.' })
  @MaxLength(200)
  title: string;

  @ApiProperty({
    description: 'Nội dung văn bản tài liệu (hoặc tải file .txt/.md/.pdf/.docx)',
  })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung tài liệu không được để trống.' })
  content: string;

  @ApiPropertyOptional({ enum: RAG_SOURCE_TYPES, default: 'POLICY_DOC' })
  @IsOptional()
  @IsIn(RAG_SOURCE_TYPES)
  sourceType?: (typeof RAG_SOURCE_TYPES)[number];

  @ApiPropertyOptional({ enum: RAG_AUDIENCES, default: 'ALL_SCHOOL' })
  @IsOptional()
  @IsIn(RAG_AUDIENCES)
  audience?: (typeof RAG_AUDIENCES)[number];

  @ApiPropertyOptional({ description: 'Khối lớp áp dụng (khi audience = GRADE)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  gradeLevel?: number;

  @ApiPropertyOptional({ description: 'ID lớp học (khi audience = CLASS)' })
  @IsOptional()
  @IsString()
  classId?: string;

  @ApiPropertyOptional({ description: 'ID học sinh (khi audience = STUDENT)' })
  @IsOptional()
  @IsString()
  studentId?: string;

  @ApiPropertyOptional({ description: 'Tên tệp gốc nếu tải lên từ file' })
  @IsOptional()
  @IsString()
  fileName?: string;
}
