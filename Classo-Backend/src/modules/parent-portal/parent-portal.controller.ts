import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ParentPortalService } from './parent-portal.service';

@ApiTags('Parent Portal — Hôm nay của con & Tóm tắt tuần')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('parent')
export class ParentPortalController {
  constructor(private readonly parentPortalService: ParentPortalService) {}

  @Get('today')
  @Roles(Role.PARENT)
  @ApiQuery({ name: 'studentId', required: false })
  @ApiOperation({
    summary: 'Màn hình "Hôm nay của con" — gom điểm danh, BTVN, điểm mới, học phí, phiếu đồng ý, xác nhận thông báo & tin GVCN',
  })
  async getToday(
    @CurrentUser() user: JwtUserPayload,
    @Query('studentId') studentId?: string,
  ) {
    const data = await this.parentPortalService.getTodaySummary(user, studentId);
    return { success: true, data };
  }

  @Get('weekly-digest')
  @Roles(Role.PARENT)
  @ApiQuery({ name: 'studentId', required: false })
  @ApiQuery({ name: 'weekStart', required: false, description: 'YYYY-MM-DD (Thứ 2 của tuần)' })
  @ApiOperation({
    summary: 'Bản tóm tắt tuần theo mẫu chuẩn (chuyên cần, điểm mới, bài tập, lịch thi, nhận xét GV)',
  })
  async getWeeklyDigest(
    @CurrentUser() user: JwtUserPayload,
    @Query('studentId') studentId?: string,
    @Query('weekStart') weekStart?: string,
  ) {
    const data = await this.parentPortalService.getWeeklyDigest(user, studentId, weekStart);
    return { success: true, data };
  }
}
