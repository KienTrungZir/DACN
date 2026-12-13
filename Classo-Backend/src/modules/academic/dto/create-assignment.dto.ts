import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateAssignmentDto {
  @ApiProperty({ description: 'ID Giáo viên' })
  @IsNotEmpty({ message: 'Giáo viên không được để trống' })
  @IsUUID('all', { message: 'ID Giáo viên không hợp lệ' })
  teacherId: string;

  @ApiProperty({ description: 'ID Lớp học' })
  @IsNotEmpty({ message: 'Lớp học không được để trống' })
  @IsUUID('all', { message: 'ID Lớp học không hợp lệ' })
  classId: string;

  @ApiProperty({ description: 'ID Môn học' })
  @IsNotEmpty({ message: 'Môn học không được để trống' })
  @IsUUID('all', { message: 'ID Môn học không hợp lệ' })
  subjectId: string;
}
