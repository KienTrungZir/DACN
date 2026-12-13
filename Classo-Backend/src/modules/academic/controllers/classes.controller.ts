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
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { CreateClassDto } from '../dto/create-class.dto';
import { UpdateClassDto } from '../dto/update-class.dto';
import { ClassesService } from '../services/classes.service';

@ApiTags('Classes - Quản lý Lớp học')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy danh sách lớp học theo niên khóa và khối' })
  @ApiQuery({ name: 'academicYearId', required: false, description: 'ID niên khóa' })
  @ApiQuery({ name: 'gradeLevel', required: false, description: 'Khối lớp (1-12)' })
  async findAll(
    @CurrentUser('schoolId') schoolId: string,
    @Query('academicYearId') academicYearId?: string,
    @Query('gradeLevel') gradeLevel?: number,
  ) {
    const data = await this.classesService.findAll(schoolId, academicYearId, gradeLevel);
    return { success: true, data };
  }

  @Get('stats')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Thống kê tổng quan lớp học' })
  @ApiQuery({ name: 'academicYearId', required: false })
  async getStats(
    @CurrentUser('schoolId') schoolId: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    const data = await this.classesService.getStats(schoolId, academicYearId);
    return { success: true, data };
  }

  @Get(':id')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Xem chi tiết lớp học kèm danh sách học sinh' })
  async findOne(@CurrentUser('schoolId') schoolId: string, @Param('id') id: string) {
    const data = await this.classesService.findOne(schoolId, id);
    return { success: true, data };
  }

  @Post()
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Tạo lớp học mới (Dành cho BGH)' })
  async create(@CurrentUser('schoolId') schoolId: string, @Body() dto: CreateClassDto) {
    const data = await this.classesService.create(schoolId, dto);
    return { success: true, message: 'Tạo lớp học thành công', data };
  }

  @Patch(':id')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Chỉnh sửa thông tin lớp học (Tên, phòng, GVCN)' })
  async update(
    @CurrentUser('schoolId') schoolId: string,
    @Param('id') id: string,
    @Body() dto: UpdateClassDto,
  ) {
    const data = await this.classesService.update(schoolId, id, dto);
    return { success: true, message: 'Cập nhật lớp học thành công', data };
  }

  @Delete(':id')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Xóa lớp học (Chỉ khi lớp chưa có học sinh)' })
  async delete(@CurrentUser('schoolId') schoolId: string, @Param('id') id: string) {
    const result = await this.classesService.delete(schoolId, id);
    return { success: true, ...result };
  }
}
