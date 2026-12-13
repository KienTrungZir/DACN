import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { CreateSubjectDto } from '../dto/create-subject.dto';
import { SubjectsService } from '../services/subjects.service';

@ApiTags('Subjects - Quản lý Môn học')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy danh mục môn học của trường' })
  @ApiQuery({ name: 'gradeLevel', required: false, description: 'Khối lớp (1-12)' })
  async findAll(
    @CurrentUser('schoolId') schoolId: string,
    @Query('gradeLevel') gradeLevel?: number,
  ) {
    const data = await this.subjectsService.findAll(schoolId, gradeLevel);
    return { success: true, data };
  }

  @Post()
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Thêm môn học mới vào danh mục' })
  async create(
    @CurrentUser('schoolId') schoolId: string,
    @Body() dto: CreateSubjectDto,
  ) {
    const data = await this.subjectsService.create(schoolId, dto);
    return { success: true, message: 'Tạo môn học thành công', data };
  }
}
