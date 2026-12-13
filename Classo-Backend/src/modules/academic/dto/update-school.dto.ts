import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class UpdateSchoolDto {
  @ApiPropertyOptional({ example: 'Trường THPT Chu Văn An' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Số 10 Thụy Khuê, Tây Hồ, Hà Nội' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: '02438233140' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'c3chuvanan@hanoiedu.vn' })
  @IsOptional()
  @IsEmail({}, { message: 'Email trường không hợp lệ' })
  email?: string;

  @ApiPropertyOptional({ example: 'https://example.com/logo.png' })
  @IsOptional()
  @IsString()
  logoUrl?: string;
}
