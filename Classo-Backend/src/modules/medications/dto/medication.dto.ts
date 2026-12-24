import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateMedicationRequestDto {
  @ApiProperty()
  @IsUUID()
  studentId: string;

  @ApiProperty({ example: 'Hapacol 250mg + Siro ho Prospan' })
  @IsString()
  @IsNotEmpty({ message: 'Tên thuốc không được để trống' })
  @MaxLength(200)
  medicineName: string;

  @ApiProperty({ example: '1 gói pha nước ấm + 5ml siro sau ăn trưa' })
  @IsString()
  @IsNotEmpty({ message: 'Liều dùng không được để trống' })
  @MaxLength(300)
  dosage: string;

  @ApiProperty({ example: ['11:30 - Sau ăn trưa'], type: [String] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Vui lòng chọn ít nhất 1 khung giờ uống thuốc' })
  @IsString({ each: true })
  scheduleTimes: string[];

  @ApiProperty({ example: '2026-12-23', description: 'Ngày bắt đầu uống thuốc (bắt buộc)' })
  @IsDateString({}, { message: 'Ngày bắt đầu không hợp lệ' })
  startDate: string;

  @ApiProperty({ example: '2026-12-26', description: 'Ngày kết thúc uống thuốc (bắt buộc)' })
  @IsDateString({}, { message: 'Ngày kết thúc không hợp lệ' })
  endDate: string;

  @ApiProperty({
    description: 'Ảnh đơn thuốc bác sĩ (Data URI hoặc URL — BẮT BUỘC)',
    example: 'data:image/png;base64,...',
  })
  @IsString()
  @IsNotEmpty({ message: 'Bắt buộc đính kèm ảnh đơn thuốc của bác sĩ' })
  prescriptionImageUrl: string;

  @ApiPropertyOptional({ example: 'Không dị ứng thuốc, bé dễ uống nếu pha với nước ấm.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  allergyNotes?: string;
}

export class ReviewMedicationDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsIn(['APPROVED', 'REJECTED'])
  status: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ example: 'Đã kiểm tra đơn thuốc bác sĩ, chấp nhận cho uống sau bữa trưa.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  nurseNote?: string;
}

export class CreateMedicationLogDto {
  @ApiProperty({ example: '2026-12-23' })
  @IsDateString()
  administeredDate: string;

  @ApiProperty({ example: '11:30 - Sau ăn trưa' })
  @IsString()
  @IsNotEmpty()
  timeSlot: string;

  @ApiProperty({ enum: ['GIVEN', 'SKIPPED'], default: 'GIVEN' })
  @IsIn(['GIVEN', 'SKIPPED'])
  status: 'GIVEN' | 'SKIPPED';

  @ApiPropertyOptional({ example: 'Học sinh đã uống đủ liều, sức khỏe ổn định.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
