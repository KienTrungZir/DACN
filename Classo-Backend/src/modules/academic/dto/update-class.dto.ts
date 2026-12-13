import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class UpdateClassDto {
  @ApiPropertyOptional({ example: '10A2', description: 'Tên lớp học' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 10, description: 'Khối (1 đến 12)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  gradeLevel?: number;

  @ApiPropertyOptional({ example: 'Phòng B102', description: 'Phòng học' })
  @IsOptional()
  @IsString()
  roomNumber?: string;

  @ApiPropertyOptional({ description: 'ID Giáo viên chủ nhiệm' })
  @IsOptional()
  @IsUUID()
  homeroomTeacherId?: string;
}
