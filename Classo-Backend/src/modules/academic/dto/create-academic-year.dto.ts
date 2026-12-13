import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsString } from 'class-validator';

export class CreateAcademicYearDto {
  @ApiProperty({ example: '2026-2027', description: 'Tên niên khóa' })
  @IsNotEmpty({ message: 'Tên niên khóa không được để trống' })
  @IsString()
  name: string;

  @ApiProperty({ example: '2026-09-05', description: 'Ngày bắt đầu' })
  @IsDateString({}, { message: 'Ngày bắt đầu không đúng định dạng YYYY-MM-DD' })
  startDate: string;

  @ApiProperty({ example: '2027-05-31', description: 'Ngày kết thúc' })
  @IsDateString({}, { message: 'Ngày kết thúc không đúng định dạng YYYY-MM-DD' })
  endDate: string;
}
