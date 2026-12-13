import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Ip,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateStudentDto } from './dto/create-student.dto';
import { CommitImportStudentsDto } from './dto/import-students.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { StudentsExcelService } from './students-excel.service';
import { StudentsService } from './students.service';

@ApiTags('Students - Hồ sơ Học sinh & Phụ huynh')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('students')
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
    private readonly studentsExcelService: StudentsExcelService,
  ) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy danh sách học sinh theo lớp hoặc từ khóa tìm kiếm' })
  @ApiQuery({ name: 'classId', required: false })
  @ApiQuery({ name: 'search', required: false })
  async findAll(
    @CurrentUser('schoolId') schoolId: string,
    @Query('classId') classId?: string,
    @Query('search') search?: string,
  ) {
    const data = await this.studentsService.findAll(schoolId, classId, search);
    return { success: true, data };
  }

  @Get('my-children')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh xem danh sách con của mình (Nghị định 13/2023)' })
  async findMyChildren(@CurrentUser() user: JwtUserPayload) {
    const data = await this.studentsService.findMyChildren(user.schoolId, user.userId);
    return { success: true, data };
  }

  @Get('import/template')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Tải file Excel mẫu nhập danh sách học sinh chuẩn Bộ GD&ĐT' })
  async downloadImportTemplate(@Res() res: Response) {
    const buffer = await this.studentsExcelService.buildTemplateBuffer();
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="mau_danh_sach_hoc_sinh_classo.xlsx"',
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Post('import/preview')
  @Roles(Role.SCHOOL_ADMIN)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiQuery({ name: 'academicYearId', required: false })
  @ApiOperation({ summary: 'Upload file Excel (.xlsx) để kiểm tra lỗi và xem trước dữ liệu' })
  async previewImport(
    @CurrentUser('schoolId') schoolId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('academicYearId') academicYearId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) để tải lên');
    }
    const data = await this.studentsExcelService.parseAndValidateExcel(
      schoolId,
      file.buffer,
      academicYearId,
    );
    return { success: true, data };
  }

  @Post('import/commit')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Xác nhận lưu danh sách học sinh hợp lệ (BullMQ nếu >100 HS)' })
  async commitImport(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: CommitImportStudentsDto,
    @Ip() ip: string,
  ) {
    const data = await this.studentsExcelService.dispatchImport(
      user.schoolId,
      user.userId,
      dto,
      ip,
    );
    return { success: true, message: data.message, data };
  }

  @Get('import/jobs/:jobId')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Theo dõi tiến trình job Import Excel chạy nền trên BullMQ' })
  async getImportJobStatus(
    @CurrentUser('schoolId') schoolId: string,
    @Param('jobId') jobId: string,
  ) {
    const data = await this.studentsExcelService.getImportJobStatus(schoolId, jobId);
    return { success: true, data };
  }

  @Get('export')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiQuery({ name: 'classId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiOperation({ summary: 'Xuất danh sách học sinh ra file Excel (.xlsx) và ghi Audit Log' })
  async exportExcel(
    @CurrentUser() user: JwtUserPayload,
    @Res() res: Response,
    @Ip() ip: string,
    @Query('classId') classId?: string,
    @Query('search') search?: string,
  ) {
    const buffer = await this.studentsExcelService.exportStudentsWorkbook(
      user.schoolId,
      user.userId,
      { classId, search },
      ip,
    );
    const dateSuffix = new Date().toISOString().slice(0, 10);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="danh_sach_hoc_sinh_${dateSuffix}.xlsx"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Get(':id')
  @Roles(Role.SCHOOL_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Xem chi tiết hồ sơ học sinh' })
  async findOne(@CurrentUser() user: JwtUserPayload, @Param('id') id: string) {
    const data = await this.studentsService.findOne(user.schoolId, id, {
      userId: user.userId,
      role: user.role,
    });
    return { success: true, data };
  }

  @Post()
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Thêm hồ sơ học sinh mới kèm xếp lớp & liên kết phụ huynh' })
  async create(@CurrentUser('schoolId') schoolId: string, @Body() dto: CreateStudentDto) {
    const data = await this.studentsService.create(schoolId, dto);
    return { success: true, message: 'Thêm học sinh thành công', data };
  }

  @Patch(':id')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Cập nhật hồ sơ hoặc chuyển lớp cho học sinh' })
  async update(
    @CurrentUser('schoolId') schoolId: string,
    @Param('id') id: string,
    @Body() dto: UpdateStudentDto,
  ) {
    const data = await this.studentsService.update(schoolId, id, dto);
    return { success: true, message: 'Cập nhật hồ sơ học sinh thành công', data };
  }

  @Delete(':id')
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Xóa hồ sơ học sinh và ghi nhật ký kiểm toán' })
  async remove(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Ip() ip: string,
  ) {
    const data = await this.studentsService.delete(user.schoolId, id, user.userId, ip);
    return { success: true, ...data };
  }
}
