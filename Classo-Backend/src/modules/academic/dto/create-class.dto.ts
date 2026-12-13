import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateClassDto {
  @ApiProperty({ example: '10A2', description: 'Tên lớp học' })
  @IsNotEmpty({ message: 'Tên lớp học không được để trống' })
  @IsString()
  name: string;

  @ApiProperty({ example: 10, description: 'Khối (1 đến 12)' })
  @IsInt({ message: 'Khối lớp phải là số nguyên' })
  @Min(1, { message: 'Khối lớp từ 1 đến 12' })
  @Max(12, { message: 'Khối lớp từ 1 đến 12' })
  gradeLevel: number;

  @ApiPropertyOptional({ example: 'Phòng A202', description: 'Phòng học' })
  @IsOptional()
  @IsString()
  roomNumber?: string;

  @ApiProperty({ description: 'ID niên khóa học' })
  @IsNotEmpty({ message: 'Niên khóa không được để trống' })
  @IsUUID('all', { message: 'ID niên khóa không hợp lệ' })
  academicYearId: string;

  @ApiPropertyOptional({ description: 'ID Giáo viên chủ nhiệm (nếu có)' })
  @IsOptional()
  @IsUUID('all', { message: 'ID Giáo viên không hợp lệ' })
  homeroomTeacherId?: string;
}
