import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class ToggleGradeLockDto {
  @ApiProperty({ example: true, description: 'true để khóa sổ điểm, false để mở lại' })
  @IsBoolean({ message: 'Trạng thái khóa phải là boolean (true/false)' })
  locked: boolean;

  @ApiPropertyOptional({ example: 'Khóa sổ điểm cuối Học kỳ 1 năm học 2026-2027' })
  @IsOptional()
  @IsString()
  note?: string;
}
