import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeaveStatus } from '@prisma/client';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class ReviewLeaveRequestDto {
  @ApiProperty({ enum: [LeaveStatus.APPROVED, LeaveStatus.REJECTED], example: LeaveStatus.APPROVED })
  @IsIn([LeaveStatus.APPROVED, LeaveStatus.REJECTED], {
    message: 'Trạng thái phê duyệt chỉ nhận APPROVED hoặc REJECTED',
  })
  status: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ example: 'Đã xác nhận đơn, chúc em mau khỏe.' })
  @IsOptional()
  @IsString()
  reviewNote?: string;
}
