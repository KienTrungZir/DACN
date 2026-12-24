import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateConsentFormDto {
  @ApiProperty({ example: 'Phiếu đồng ý tham gia dã ngoại thực tế tại Thảo Cầm Viên' })
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề phiếu đồng ý không được để trống' })
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Kính mong Quý phụ huynh xác nhận cho học sinh tham gia hoạt động ngoại khóa...' })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung phiếu đồng ý không được để trống' })
  @MaxLength(4000)
  description: string;

  @ApiPropertyOptional({
    enum: ['FIELD_TRIP', 'HEALTH_CHECK', 'EXTRACURRICULAR', 'MEDIA_PHOTO'],
    default: 'FIELD_TRIP',
  })
  @IsOptional()
  @IsIn(['FIELD_TRIP', 'HEALTH_CHECK', 'EXTRACURRICULAR', 'MEDIA_PHOTO'])
  category?: string;

  @ApiProperty({ enum: ['ALL_SCHOOL', 'GRADE', 'CLASS'], default: 'CLASS' })
  @IsIn(['ALL_SCHOOL', 'GRADE', 'CLASS'])
  targetScope: string;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  gradeLevel?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  classId?: string;

  @ApiProperty({ example: '2026-12-30T17:00:00.000Z' })
  @IsDateString({}, { message: 'Hạn phản hồi không đúng định dạng ngày giờ' })
  deadline: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  attachments?: string[];
}

export class RespondConsentDto {
  @ApiProperty()
  @IsUUID()
  studentId: string;

  @ApiProperty({ enum: ['APPROVED', 'DECLINED'] })
  @IsIn(['APPROVED', 'DECLINED'], { message: 'Lựa chọn phải là APPROVED hoặc DECLINED' })
  decision: 'APPROVED' | 'DECLINED';

  @ApiPropertyOptional({ example: 'Gia đình đồng ý, lưu ý bé bị say xe nhẹ.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
