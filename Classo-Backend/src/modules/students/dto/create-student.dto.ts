import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateStudentDto {
  @ApiProperty({ example: 'HS2026-002', description: 'Mã học sinh' })
  @IsNotEmpty({ message: 'Mã học sinh không được để trống' })
  @IsString()
  studentCode: string;

  @ApiProperty({ example: 'Nguyễn Minh Anh', description: 'Họ và tên học sinh' })
  @IsNotEmpty({ message: 'Họ tên học sinh không được để trống' })
  @IsString()
  fullName: string;

  @ApiProperty({ example: '2011-08-20', description: 'Ngày sinh (YYYY-MM-DD)' })
  @IsDateString({}, { message: 'Ngày sinh không đúng định dạng YYYY-MM-DD' })
  dateOfBirth: string;

  @ApiProperty({ example: 'Nữ', description: 'Giới tính (Nam/Nữ)' })
  @IsNotEmpty({ message: 'Giới tính không được để trống' })
  @IsString()
  gender: string;

  @ApiPropertyOptional({ example: 'Quận Tây Hồ, Hà Nội', description: 'Địa chỉ cư trú' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'ID Lớp học muốn xếp vào' })
  @IsOptional()
  @IsUUID('all', { message: 'ID lớp học không hợp lệ' })
  classId?: string;

  @ApiPropertyOptional({ example: 'Nguyễn Văn Hùng', description: 'Họ tên Phụ huynh liên kết' })
  @IsOptional()
  @IsString()
  parentFullName?: string;

  @ApiPropertyOptional({ example: '0912345678', description: 'Số điện thoại Phụ huynh (tự động tạo tài khoản nếu chưa có)' })
  @IsOptional()
  @IsString()
  parentPhone?: string;

  @ApiPropertyOptional({ example: 'Bố', description: 'Quan hệ với học sinh (Bố/Mẹ/Người giám hộ)' })
  @IsOptional()
  @IsString()
  parentRelationship?: string;
}
