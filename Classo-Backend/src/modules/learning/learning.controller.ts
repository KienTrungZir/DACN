import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateExamScheduleDto, CreateHomeworkDto } from './dto/learning.dto';
import { LearningService } from './learning.service';

@ApiTags('Learning — Bài tập về nhà & Lịch thi')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('learning')
export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  @Get('homeworks')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiQuery({ name: 'classId', required: false })
  @ApiOperation({ summary: 'Danh sách bài tập về nhà theo phạm vi lớp học của người dùng' })
  async listHomeworks(
    @CurrentUser() user: JwtUserPayload,
    @Query('classId') classId?: string,
  ) {
    const data = await this.learningService.listHomeworks(user, classId);
    return { success: true, data };
  }

  @Post('homeworks')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Giáo viên / BGH giao bài tập về nhà mới cho lớp' })
  async createHomework(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: CreateHomeworkDto,
  ) {
    const data = await this.learningService.createHomework(user, dto);
    return { success: true, message: 'Đã giao bài tập về nhà thành công', data };
  }

  @Patch('homeworks/:id/toggle')
  @Roles(Role.STUDENT, Role.PARENT)
  @ApiOperation({ summary: 'Học sinh đánh dấu hoàn thành / chưa hoàn thành bài tập' })
  async toggleHomework(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
  ) {
    const data = await this.learningService.toggleHomeworkCompletion(user, id);
    return { success: true, data };
  }

  @Delete('homeworks/:id')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Xóa bài tập về nhà' })
  async deleteHomework(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
  ) {
    const data = await this.learningService.deleteHomework(user, id);
    return { success: true, ...data };
  }

  @Get('exams')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiQuery({ name: 'classId', required: false })
  @ApiOperation({ summary: 'Tra cứu lịch thi & phòng thi từ CSDL' })
  async listExams(
    @CurrentUser() user: JwtUserPayload,
    @Query('classId') classId?: string,
  ) {
    const data = await this.learningService.listExams(user, classId);
    return { success: true, data };
  }

  @Post('exams')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Tạo lịch thi & phòng thi mới' })
  async createExam(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: CreateExamScheduleDto,
  ) {
    const data = await this.learningService.createExam(user, dto);
    return { success: true, message: 'Đã tạo lịch thi thành công', data };
  }

  @Delete('exams/:id')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Xóa lịch thi' })
  async deleteExam(
    @CurrentUser('schoolId') schoolId: string,
    @Param('id') id: string,
  ) {
    const data = await this.learningService.deleteExam(schoolId, id);
    return { success: true, ...data };
  }
}
