import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

export class CreateSubjectDto {
  @ApiProperty({ example: 'Ngữ Văn', description: 'Tên môn học' })
  @IsNotEmpty({ message: 'Tên môn học không được để trống' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'VAN-10', description: 'Mã môn học' })
  @IsNotEmpty({ message: 'Mã môn học không được để trống' })
  @IsString()
  code: string;

  @ApiProperty({ example: 10, description: 'Khối lớp học môn này' })
  @IsInt()
  @Min(1)
  @Max(12)
  gradeLevel: number;
}
