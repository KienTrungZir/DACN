import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export class AttendanceItemDto {
  @ApiProperty({ description: 'ID học sinh' })
  @IsNotEmpty({ message: 'ID học sinh không được để trống' })
  @IsUUID('all')
  studentId: string;

  @ApiProperty({ enum: AttendanceStatus, example: AttendanceStatus.PRESENT })
  @IsEnum(AttendanceStatus, {
    message: 'Trạng thái phải là PRESENT, EXCUSED_ABSENCE, UNEXCUSED_ABSENCE hoặc LATE',
  })
  status: AttendanceStatus;

  @ApiPropertyOptional({ example: 'Nghỉ ốm có đơn của phụ huynh' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class BulkAttendanceDto {
  @ApiProperty({ example: '2026-12-02', description: 'Ngày điểm danh (YYYY-MM-DD)' })
  @IsDateString({}, { message: 'Ngày điểm danh phải đúng định dạng YYYY-MM-DD' })
  date: string;

  @ApiProperty({ type: [AttendanceItemDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Danh sách điểm danh phải có ít nhất 1 học sinh' })
  @ValidateNested({ each: true })
  @Type(() => AttendanceItemDto)
  records: AttendanceItemDto[];
}
