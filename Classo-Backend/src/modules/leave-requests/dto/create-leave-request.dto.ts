import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsDateString, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateLeaveRequestDto {
  @ApiProperty({ description: 'ID học sinh (con của phụ huynh)' })
  @IsNotEmpty({ message: 'Vui lòng chọn học sinh' })
  @IsUUID('all', { message: 'ID học sinh không hợp lệ' })
  studentId: string;

  @ApiProperty({ example: '2026-12-03', description: 'Nghỉ từ ngày (YYYY-MM-DD)' })
  @IsDateString({}, { message: 'Ngày bắt đầu phải đúng định dạng YYYY-MM-DD' })
  fromDate: string;

  @ApiProperty({ example: '2026-12-03', description: 'Nghỉ đến ngày (YYYY-MM-DD)' })
  @IsDateString({}, { message: 'Ngày kết thúc phải đúng định dạng YYYY-MM-DD' })
  toDate: string;

  @ApiProperty({ example: 'Con bị sốt siêu vi, gia đình xin phép cho con nghỉ 1 ngày theo chỉ định bác sĩ.' })
  @IsNotEmpty({ message: 'Vui lòng nhập lý do xin nghỉ học' })
  @IsString()
  reason: string;

  @ApiPropertyOptional({ type: [String], example: ['don_kham_benh.jpg'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];
}
