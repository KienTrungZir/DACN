import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateMealCutDto {
  @ApiProperty()
  @IsUUID()
  studentId: string;

  @ApiProperty({ example: '2026-12-25', description: 'Ngày báo cắt cơm (YYYY-MM-DD)' })
  @IsDateString({}, { message: 'Ngày báo cắt cơm không hợp lệ' })
  mealDate: string;

  @ApiPropertyOptional({ example: 'Gia đình đón con về ăn trưa tại nhà' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class UpsertDietaryProfileDto {
  @ApiProperty({ example: ['Hải sản', 'Đậu phộng'], type: [String] })
  @IsArray()
  @IsString({ each: true })
  allergens: string[];

  @ApiPropertyOptional({ example: 'Dị ứng nhẹ với dứa tươi' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  otherAllergy?: string;

  @ApiPropertyOptional({ example: 'Đề nghị nhà bếp thay tôm/cá bằng thịt nạc thăn hoặc trứng' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  substituteNote?: string;
}

export class UpdateWeeklyMenuDayDto {
  @ApiProperty({ example: 2 })
  dayOfWeek: number;

  @ApiProperty({ example: 'Thứ 2' })
  @IsString()
  dayLabel: string;

  @ApiProperty({ example: 'Gà kho gừng' })
  @IsString()
  lunchMain: string;

  @ApiProperty({ example: 'Đậu phụ sốt cà chua' })
  @IsString()
  lunchSide: string;

  @ApiProperty({ example: 'Canh rau cải thịt băm' })
  @IsString()
  lunchSoup: string;

  @ApiProperty({ example: 'Chuối tiêu' })
  @IsString()
  fruit: string;

  @ApiProperty({ example: 'Sữa tươi TH True Milk (14:35)' })
  @IsString()
  afternoonSnack: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  allergenTags?: string[];
}

export class UpdateWeeklyMenuDto {
  @ApiProperty({ type: [UpdateWeeklyMenuDayDto] })
  @IsArray()
  menu: UpdateWeeklyMenuDayDto[];
}
