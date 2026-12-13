import { Body, Controller, Get, Ip, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { BulkUpsertGradesDto } from './dto/bulk-upsert-grades.dto';
import { ToggleGradeLockDto } from './dto/toggle-grade-lock.dto';
import { GradesService } from './grades.service';

@ApiTags('Grades - Sổ điểm Điện tử Zero-Lag')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('grades')
export class GradesController {
  constructor(private readonly gradesService: GradesService) {}

  @Get('sheet')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy bảng điểm cả lớp theo môn & học kỳ' })
  @ApiQuery({ name: 'classId', required: true })
  @ApiQuery({ name: 'subjectId', required: true })
  @ApiQuery({ name: 'semesterId', required: true })
  async getSheet(
    @CurrentUser() user: JwtUserPayload,
    @Query('classId') classId: string,
    @Query('subjectId') subjectId: string,
    @Query('semesterId') semesterId: string,
  ) {
    const data = await this.gradesService.getGradeSheet(user, classId, subjectId, semesterId);
    return { success: true, data };
  }

  @Post('bulk')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lưu điểm hàng loạt cho lớp & ghi Audit Trail khi sửa điểm' })
  async bulkUpsert(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: BulkUpsertGradesDto,
    @Ip() ip: string,
  ) {
    const data = await this.gradesService.bulkUpsertGrades(user, dto, ip);
    return {
      success: true,
      message: `Đã lưu ${data.savedCount} đầu điểm môn ${data.subjectName} lớp ${data.className}`,
      data,
    };
  }

  @Get('my-children')
  @Roles(Role.PARENT)
  @ApiQuery({ name: 'semesterId', required: false })
  @ApiOperation({ summary: 'Phụ huynh xem bảng điểm của con mình' })
  async getMyChildren(
    @CurrentUser() user: JwtUserPayload,
    @Query('semesterId') semesterId?: string,
  ) {
    const data = await this.gradesService.getMyChildrenGrades(user, semesterId);
    return { success: true, data };
  }

  @Get('my-grades')
  @Roles(Role.STUDENT)
  @ApiQuery({ name: 'semesterId', required: false })
  @ApiOperation({ summary: 'Học sinh xem bảng điểm cá nhân' })
  async getMyGrades(
    @CurrentUser() user: JwtUserPayload,
    @Query('semesterId') semesterId?: string,
  ) {
    const data = await this.gradesService.getMyGrades(user, semesterId);
    return { success: true, data };
  }

  @Patch('semesters/:semesterId/lock')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'BGH khóa hoặc mở khóa cổng nhập điểm theo học kỳ' })
  async toggleLock(
    @CurrentUser() user: JwtUserPayload,
    @Param('semesterId') semesterId: string,
    @Body() dto: ToggleGradeLockDto,
    @Ip() ip: string,
  ) {
    const data = await this.gradesService.toggleSemesterLock(user, semesterId, dto, ip);
    return {
      success: true,
      message: dto.locked
        ? `Đã khóa sổ điểm ${data.semesterName}`
        : `Đã mở khóa sổ điểm ${data.semesterName}`,
      data,
    };
  }

  @Get('analytics')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiQuery({ name: 'semesterId', required: false })
  @ApiQuery({ name: 'gradeLevel', required: false })
  @ApiOperation({ summary: 'BGH xem thống kê tỷ lệ học lực (Giỏi/Khá/TB/Yếu) toàn trường' })
  async getAnalytics(
    @CurrentUser('schoolId') schoolId: string,
    @Query('semesterId') semesterId?: string,
    @Query('gradeLevel') gradeLevel?: number,
  ) {
    const data = await this.gradesService.getSchoolAnalytics(schoolId, semesterId, gradeLevel);
    return { success: true, data };
  }
}
