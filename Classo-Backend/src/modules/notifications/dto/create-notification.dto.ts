import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export enum NotificationTargetScope {
  ALL_SCHOOL = 'ALL_SCHOOL',
  GRADE = 'GRADE',
  CLASS = 'CLASS',
  USER = 'USER',
}

export enum NotificationCategory {
  GENERAL = 'GENERAL',
  ACADEMIC = 'ACADEMIC',
  EVENT = 'EVENT',
  ATTENDANCE = 'ATTENDANCE',
  URGENT = 'URGENT',
}

export enum NotificationPriority {
  NORMAL = 'NORMAL',
  URGENT = 'URGENT',
}

export class CreateNotificationDto {
  @ApiProperty({ example: 'Thông báo lịch họp Phụ huynh học kỳ 1' })
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề thông báo không được để trống' })
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Kính mời Quý phụ huynh tham dự buổi họp lúc 08:00 Chủ nhật ngày 14/12/2026.' })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung thông báo không được để trống' })
  @MaxLength(4000)
  content: string;

  @ApiPropertyOptional({ enum: NotificationCategory, default: NotificationCategory.GENERAL })
  @IsOptional()
  @IsEnum(NotificationCategory)
  category?: NotificationCategory;

  @ApiPropertyOptional({ enum: NotificationPriority, default: NotificationPriority.NORMAL })
  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @ApiProperty({ enum: NotificationTargetScope, default: NotificationTargetScope.ALL_SCHOOL })
  @IsEnum(NotificationTargetScope)
  targetScope: NotificationTargetScope;

  @ApiPropertyOptional({ example: 10, description: 'Bắt buộc khi targetScope = GRADE' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  targetGrade?: number;

  @ApiPropertyOptional({ description: 'Bắt buộc khi targetScope = CLASS' })
  @IsOptional()
  @IsUUID()
  targetClassId?: string;

  @ApiPropertyOptional({ description: 'Bắt buộc khi targetScope = USER' })
  @IsOptional()
  @IsUUID()
  targetUserId?: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Bật yêu cầu Phụ huynh bấm "Đã đọc và xác nhận" cho thông báo quan trọng',
  })
  @IsOptional()
  @IsBoolean()
  requireAcknowledge?: boolean;
}
