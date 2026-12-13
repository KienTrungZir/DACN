import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class UpdateTeacherDto {
  @ApiPropertyOptional({ example: 'Nguyễn Văn A' })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional({ example: '0900000003' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'nguyenvana@chuvanan.edu.vn' })
  @IsOptional()
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  email?: string;

  @ApiPropertyOptional({ example: 'GV-TOAN-01' })
  @IsOptional()
  @IsString()
  teacherCode?: string;

  @ApiPropertyOptional({ example: 'Toán học' })
  @IsOptional()
  @IsString()
  specialtySubject?: string;

  @ApiPropertyOptional({ example: 'Thạc sĩ Sư phạm Toán' })
  @IsOptional()
  @IsString()
  qualification?: string;
}
