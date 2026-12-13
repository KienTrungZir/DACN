import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { CreateTeacherDto } from '../dto/create-teacher.dto';
import { TeachersService } from '../services/teachers.service';

@ApiTags('Teachers - Quản lý Giáo viên')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy danh sách giáo viên trong trường kèm phân công giảng dạy' })
  async findAll(@CurrentUser('schoolId') schoolId: string) {
    const data = await this.teachersService.findAll(schoolId);
    return { success: true, data };
  }

  @Post()
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Thêm hồ sơ giáo viên mới (Dành cho BGH)' })
  async create(@CurrentUser('schoolId') schoolId: string, @Body() dto: CreateTeacherDto) {
    const data = await this.teachersService.create(schoolId, dto);
    return { success: true, message: 'Thêm giáo viên thành công', data };
  }
}
