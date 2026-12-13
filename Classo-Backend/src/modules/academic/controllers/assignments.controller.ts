import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { CreateAssignmentDto } from '../dto/create-assignment.dto';
import { AssignmentsService } from '../services/assignments.service';

@ApiTags('Assignments - Ma trận Phân công Giảng dạy')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('assignments')
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy danh sách phân công giảng dạy theo lớp hoặc giáo viên' })
  @ApiQuery({ name: 'classId', required: false })
  @ApiQuery({ name: 'teacherId', required: false })
  async findAll(
    @CurrentUser('schoolId') schoolId: string,
    @Query('classId') classId?: string,
    @Query('teacherId') teacherId?: string,
  ) {
    const data = await this.assignmentsService.findAll(schoolId, classId, teacherId);
    return { success: true, data };
  }

  @Post()
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Phân công giáo viên dạy môn học tại lớp (Dành cho BGH)' })
  async create(@CurrentUser('schoolId') schoolId: string, @Body() dto: CreateAssignmentDto) {
    const data = await this.assignmentsService.create(schoolId, dto);
    return { success: true, message: 'Phân công giảng dạy thành công', data };
  }

  @Delete(':id')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Xóa phân công giảng dạy' })
  async delete(@CurrentUser('schoolId') schoolId: string, @Param('id') id: string) {
    const res = await this.assignmentsService.delete(schoolId, id);
    return { success: true, ...res };
  }
}
