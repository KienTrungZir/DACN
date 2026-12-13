import { Body, Controller, Get, Ip, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { LeaveStatus, Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { ReviewLeaveRequestDto } from './dto/review-leave-request.dto';
import { LeaveRequestsService } from './leave-requests.service';

@ApiTags('Leave Requests - Đơn xin Nghỉ học Trực tuyến')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leave-requests')
export class LeaveRequestsController {
  constructor(private readonly leaveRequestsService: LeaveRequestsService) {}

  @Post()
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh nộp đơn xin phép nghỉ học cho con' })
  async submit(@CurrentUser() user: JwtUserPayload, @Body() dto: CreateLeaveRequestDto) {
    const data = await this.leaveRequestsService.submit(user, dto);
    return {
      success: true,
      message: 'Đã gửi đơn xin phép nghỉ học tới Giáo viên chủ nhiệm',
      data,
    };
  }

  @Get('my-children')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh xem lịch sử đơn xin nghỉ học của con' })
  async findMyChildren(@CurrentUser() user: JwtUserPayload) {
    const data = await this.leaveRequestsService.findMyChildrenRequests(user);
    return { success: true, data };
  }

  @Get('inbox')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN)
  @ApiQuery({ name: 'status', required: false, enum: LeaveStatus })
  @ApiOperation({ summary: 'Hộp thư duyệt đơn xin nghỉ dành cho GVCN & BGH' })
  async getInbox(
    @CurrentUser() user: JwtUserPayload,
    @Query('status') status?: LeaveStatus,
  ) {
    const data = await this.leaveRequestsService.getInbox(user, status);
    return { success: true, data };
  }

  @Patch(':id/review')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'GVCN phê duyệt/từ chối đơn & tự đồng bộ sang Điểm danh' })
  async review(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Body() dto: ReviewLeaveRequestDto,
    @Ip() ip: string,
  ) {
    const data = await this.leaveRequestsService.review(user, id, dto, ip);
    return {
      success: true,
      message:
        dto.status === LeaveStatus.APPROVED
          ? `Đã phê duyệt đơn và tự động đồng bộ ${data.syncedAttendanceDays} ngày Vắng phép`
          : 'Đã từ chối đơn xin nghỉ học',
      data,
    };
  }
}
