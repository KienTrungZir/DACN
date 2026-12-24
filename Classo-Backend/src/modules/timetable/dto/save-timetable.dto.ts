import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class TimetableSlotDto {
  @ApiProperty({ example: 2, description: 'Thứ trong tuần (2 = Thứ 2 .. 7 = Thứ 7)' })
  @IsInt()
  @Min(2)
  @Max(7)
  dayOfWeek: number;

  @ApiProperty({ example: 1, description: 'Tiết học (1..10)' })
  @IsInt()
  @Min(1)
  @Max(10)
  period: number;

  @ApiProperty({ example: '07:15' })
  @IsString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: '08:00' })
  @IsString()
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({ example: 'Toán học' })
  @IsString()
  @IsNotEmpty()
  subjectName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subjectId?: string;

  @ApiProperty({ example: 'Thầy Nguyễn Văn A' })
  @IsString()
  @IsNotEmpty()
  teacherName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  teacherId?: string;

  @ApiProperty({ example: 'Phòng 201' })
  @IsString()
  @IsNotEmpty()
  room: string;
}

export class SaveClassTimetableDto {
  @ApiProperty({ type: [TimetableSlotDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TimetableSlotDto)
  slots: TimetableSlotDto[];
}

export class CreateChecklistItemDto {
  @ApiProperty({ example: 5, description: 'Thứ áp dụng (2..6, hoặc 0 = mọi ngày)' })
  @IsInt()
  @Min(0)
  @Max(7)
  dayOfWeek: number;

  @ApiProperty({ example: 'Mang 2 tờ giấy màu thủ công + kéo đầu tròn' })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung đồ dùng cần mang không được để trống' })
  title: string;

  @ApiPropertyOptional({ example: 'Dùng cho tiết Hoạt động trải nghiệm chiều Thứ 5' })
  @IsOptional()
  @IsString()
  note?: string;
}
