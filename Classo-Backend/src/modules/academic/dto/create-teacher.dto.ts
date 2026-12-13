import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateTeacherDto {
  @ApiProperty({ example: 'Trần Thị B', description: 'Họ và tên giáo viên' })
  @IsNotEmpty({ message: 'Họ tên giáo viên không được để trống' })
  @IsString()
  fullName: string;

  @ApiProperty({ example: '0900000010', description: 'Số điện thoại đăng nhập' })
  @IsNotEmpty({ message: 'Số điện thoại không được để trống' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ example: 'tranthib@chuvanan.edu.vn', description: 'Email giáo viên' })
  @IsOptional()
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  email?: string;

  @ApiProperty({ example: 'GV-VAN-02', description: 'Mã giáo viên trong trường' })
  @IsNotEmpty({ message: 'Mã giáo viên không được để trống' })
  @IsString()
  teacherCode: string;

  @ApiPropertyOptional({ example: 'Ngữ Văn', description: 'Chuyên môn giảng dạy' })
  @IsOptional()
  @IsString()
  specialtySubject?: string;

  @ApiPropertyOptional({ example: 'Cử nhân Sư phạm Ngữ Văn', description: 'Trình độ chuyên môn' })
  @IsOptional()
  @IsString()
  qualification?: string;

  @ApiPropertyOptional({ example: 'Password@123', description: 'Mật khẩu mặc định (mặc định Password@123)' })
  @IsOptional()
  @MinLength(6)
  @IsString()
  password?: string;
}
