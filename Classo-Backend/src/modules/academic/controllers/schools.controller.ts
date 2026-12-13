import { Body, Controller, Get, Ip, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UpdateSchoolDto } from '../dto/update-school.dto';
import { SchoolsService } from '../services/schools.service';

@ApiTags('Schools - Thông tin Trường học & Tổng quan BGH')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('schools')
export class SchoolsController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Get('current')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Lấy thông tin trường học hiện tại kèm các niên khóa' })
  async getCurrent(@CurrentUser('schoolId') schoolId: string) {
    const data = await this.schoolsService.getCurrentSchool(schoolId);
    return { success: true, data };
  }

  @Patch('current')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'BGH cập nhật thông tin & cài đặt trường học' })
  async updateCurrent(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: UpdateSchoolDto,
    @Ip() ip: string,
  ) {
    const data = await this.schoolsService.updateCurrentSchool(user, dto, ip);
    return { success: true, message: 'Cập nhật thông tin trường học thành công', data };
  }

  @Get('dashboard')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Tổng quan Dashboard BGH lấy 100% số liệu thực từ PostgreSQL' })
  async getDashboard(@CurrentUser('schoolId') schoolId: string) {
    const data = await this.schoolsService.getDashboardOverview(schoolId);
    return { success: true, data };
  }
}
