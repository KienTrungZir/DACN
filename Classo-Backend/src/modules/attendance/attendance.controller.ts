import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AttendanceService } from './attendance.service';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';

@ApiTags('Attendance - Điểm danh & Báo vắng Realtime')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get('stats')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Thống kê tỷ lệ chuyên cần theo trường hoặc lớp' })
  @ApiQuery({ name: 'classId', required: false })
  @ApiQuery({ name: 'fromDate', required: false })
  @ApiQuery({ name: 'toDate', required: false })
  async getStats(
    @CurrentUser('schoolId') schoolId: string,
    @Query('classId') classId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    const data = await this.attendanceService.getStats(schoolId, classId, fromDate, toDate);
    return { success: true, data };
  }

  @Get('my-children')
  @Roles(Role.PARENT)
  @ApiQuery({ name: 'date', required: false })
  @ApiOperation({ summary: 'Phụ huynh xem trạng thái điểm danh hôm nay & lịch sử của con' })
  async getMyChildren(
    @CurrentUser() user: JwtUserPayload,
    @Query('date') date?: string,
  ) {
    const data = await this.attendanceService.getMyChildrenAttendance(user, date);
    return { success: true, data };
  }

  @Get('my-records')
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Học sinh xem lịch sử điểm danh cá nhân' })
  async getMyRecords(@CurrentUser() user: JwtUserPayload) {
    const data = await this.attendanceService.getMyAttendance(user);
    return { success: true, data };
  }

  @Get('class/:classId')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiQuery({ name: 'date', required: false, description: 'YYYY-MM-DD (mặc định hôm nay)' })
  @ApiOperation({ summary: 'Lấy bảng điểm danh theo lớp và ngày' })
  async getClassAttendance(
    @CurrentUser() user: JwtUserPayload,
    @Param('classId') classId: string,
    @Query('date') date?: string,
  ) {
    const data = await this.attendanceService.getClassAttendance(user, classId, date);
    return { success: true, data };
  }

  @Post('class/:classId/bulk')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lưu điểm danh cả lớp 1-chạm và gửi thông báo realtime cho phụ huynh' })
  async submitBulk(
    @CurrentUser() user: JwtUserPayload,
    @Param('classId') classId: string,
    @Body() dto: BulkAttendanceDto,
  ) {
    const data = await this.attendanceService.submitBulkAttendance(user, classId, dto);
    return {
      success: true,
      message: `Đã lưu điểm danh lớp ${data.className} (${data.savedCount} học sinh)`,
      data,
    };
  }
}
