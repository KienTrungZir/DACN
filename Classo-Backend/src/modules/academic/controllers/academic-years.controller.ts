import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { CreateAcademicYearDto } from '../dto/create-academic-year.dto';
import { AcademicYearsService } from '../services/academic-years.service';

@ApiTags('Academic Years - Quản lý Niên khóa')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('academic-years')
export class AcademicYearsController {
  constructor(private readonly academicYearsService: AcademicYearsService) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy danh sách tất cả các niên khóa của trường' })
  async findAll(@CurrentUser('schoolId') schoolId: string) {
    const data = await this.academicYearsService.findAll(schoolId);
    return { success: true, data };
  }

  @Get('current')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Lấy niên khóa hiện tại của trường' })
  async findCurrent(@CurrentUser('schoolId') schoolId: string) {
    const data = await this.academicYearsService.findCurrent(schoolId);
    return { success: true, data };
  }

  @Post()
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Tạo niên khóa mới' })
  async create(
    @CurrentUser('schoolId') schoolId: string,
    @Body() dto: CreateAcademicYearDto,
  ) {
    const data = await this.academicYearsService.create(schoolId, dto);
    return { success: true, message: 'Tạo niên khóa thành công', data };
  }

  @Patch(':id/set-current')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Đặt một niên khóa làm niên khóa hiện tại' })
  async setCurrent(
    @CurrentUser('schoolId') schoolId: string,
    @Param('id') id: string,
  ) {
    const data = await this.academicYearsService.setCurrent(schoolId, id);
    return { success: true, message: 'Đã đặt làm niên khóa hiện tại', data };
  }

  @Patch('semesters/:semesterId/set-current')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Đặt một học kỳ làm học kỳ hiện tại của trường' })
  async setCurrentSemester(
    @CurrentUser('schoolId') schoolId: string,
    @Param('semesterId') semesterId: string,
  ) {
    const data = await this.academicYearsService.setCurrentSemester(schoolId, semesterId);
    return { success: true, message: `Đã chuyển sang ${data.name}`, data };
  }
}
