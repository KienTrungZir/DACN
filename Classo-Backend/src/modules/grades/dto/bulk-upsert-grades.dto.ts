import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AssessmentType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class GradeItemDto {
  @ApiProperty({ description: 'ID học sinh' })
  @IsNotEmpty()
  @IsUUID('all')
  studentId: string;

  @ApiProperty({ enum: AssessmentType, example: AssessmentType.MID_TERM })
  @IsEnum(AssessmentType, {
    message: 'Loại điểm phải là ORAL, MINUTE_15, MINUTE_45, MID_TERM hoặc FINAL_TERM',
  })
  assessmentType: AssessmentType;

  @ApiPropertyOptional({ example: 8.5, minimum: 0, maximum: 10, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Điểm số tối đa 2 chữ số thập phân' })
  @Min(0, { message: 'Điểm số không được nhỏ hơn 0' })
  @Max(10, { message: 'Điểm số không được lớn hơn 10' })
  score?: number | null;

  @ApiPropertyOptional({ example: 'Tiếp thu bài nhanh, trình bày sạch sẽ' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiPropertyOptional({ example: 'Cập nhật lại điểm chấm phúc khảo' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class BulkUpsertGradesDto {
  @ApiProperty({ description: 'ID lớp học' })
  @IsNotEmpty()
  @IsUUID('all')
  classId: string;

  @ApiProperty({ description: 'ID môn học' })
  @IsNotEmpty()
  @IsUUID('all')
  subjectId: string;

  @ApiProperty({ description: 'ID học kỳ' })
  @IsNotEmpty()
  @IsUUID('all')
  semesterId: string;

  @ApiProperty({ type: [GradeItemDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Danh sách điểm cần lưu không được rỗng' })
  @ValidateNested({ each: true })
  @Type(() => GradeItemDto)
  entries: GradeItemDto[];
}
