import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateHomeworkDto {
  @ApiProperty({ description: 'ID lớp học được giao bài' })
  @IsUUID('all')
  classId: string;

  @ApiPropertyOptional({ description: 'ID môn học' })
  @IsOptional()
  @IsUUID('all')
  subjectId?: string;

  @ApiProperty({ example: 'Hoàn thành bộ đề cương Chương III — Hệ thức lượng trong tam giác' })
  @IsNotEmpty({ message: 'Tiêu đề bài tập không được để trống' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Làm bài 1 đến bài 5 trang 68 SGK' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '2026-12-18' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class CreateExamScheduleDto {
  @ApiPropertyOptional({ description: 'ID lớp học (nếu lịch thi riêng của lớp)' })
  @IsOptional()
  @IsUUID('all')
  classId?: string;

  @ApiPropertyOptional({ example: 10, description: 'Khối lớp (10, 11, 12)' })
  @IsOptional()
  @IsInt()
  gradeLevel?: number;

  @ApiPropertyOptional({ description: 'ID môn thi' })
  @IsOptional()
  @IsUUID('all')
  subjectId?: string;

  @ApiPropertyOptional({ description: 'ID học kỳ' })
  @IsOptional()
  @IsUUID('all')
  semesterId?: string;

  @ApiProperty({ example: 'Toán học (Cuối HK1)' })
  @IsNotEmpty({ message: 'Tên kỳ thi/môn thi không được để trống' })
  @IsString()
  title: string;

  @ApiProperty({ example: '2026-12-18' })
  @IsDateString()
  examDate: string;

  @ApiProperty({ example: '07:30 - 09:00 (90 phút)' })
  @IsNotEmpty()
  @IsString()
  timeSlot: string;

  @ApiProperty({ example: 'Phòng thi 04' })
  @IsNotEmpty()
  @IsString()
  room: string;

  @ApiPropertyOptional({ example: 'Mang theo thẻ học sinh và máy tính cầm tay' })
  @IsOptional()
  @IsString()
  notes?: string;
}
