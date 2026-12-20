import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Ip,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CamerasService } from './cameras.service';
import {
  CreateCameraDto,
  IngestAiCameraEventDto,
  ReviewCameraAlertDto,
  UpdateCameraDto,
} from './dto/camera.dto';

@ApiTags('Classroom Cameras & AI Vision Safety')
@Controller('cameras')
export class CamerasController {
  constructor(private readonly camerasService: CamerasService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Danh sách Camera theo đúng vai trò (BGH toàn trường, GV lớp CN, PH lớp con)' })
  listCameras(
    @CurrentUser() user: JwtUserPayload,
    @Query('zoneType') zoneType?: string,
    @Query('gradeLevel') gradeLevel?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.camerasService.listCameras(user, {
      zoneType,
      gradeLevel: gradeLevel ? Number(gradeLevel) : undefined,
      status,
      search,
    });
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'BGH thêm Camera lớp học / khu vực mới' })
  createCamera(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: CreateCameraDto,
    @Ip() ip: string,
  ) {
    return this.camerasService.createCamera(user, dto, ip);
  }

  @Post('seed-defaults')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Khởi tạo nhanh 9 Camera chuẩn Trường Tiểu học Kim Đồng + 3 sự kiện AI mẫu' })
  seedDefaults(@CurrentUser() user: JwtUserPayload) {
    return this.camerasService.seedSchoolCameras(user.schoolId, user.userId);
  }

  @Get('alerts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Danh sách cảnh báo an ninh AI 2 tầng (YOLO11-pose + VLM)' })
  listAlerts(
    @CurrentUser() user: JwtUserPayload,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    return this.camerasService.listAlerts(user, {
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Patch('alerts/:id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'BGH xác nhận sự cố thật / đánh dấu báo nhầm (Hard Negative) / đã xử lý' })
  reviewAlert(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Body() dto: ReviewCameraAlertDto,
    @Ip() ip: string,
  ) {
    return this.camerasService.reviewAlert(user, id, dto, ip);
  }

  @Get('audit-logs')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Nhật ký kiểm toán truy cập & cấu hình Camera (Nghị định 13/2023)' })
  getAuditLogs(@CurrentUser() user: JwtUserPayload, @Query('limit') limit?: string) {
    return this.camerasService.getCameraAuditLogs(
      user.schoolId,
      limit ? Number(limit) : 25,
    );
  }

  @Post('ai-events')
  @ApiOperation({
    summary: 'Internal Webhook nhận sự kiện AI 2 tầng từ dịch vụ Python Classo-Vision (X-Vision-Secret)',
  })
  ingestAiEvent(
    @Body() dto: IngestAiCameraEventDto,
    @Headers('x-vision-secret') visionSecret?: string,
    @Ip() ip?: string,
  ) {
    return this.camerasService.ingestAiEvent(dto, visionSecret, undefined, ip);
  }

  @Post('ai-events/simulate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'BGH giả lập bắn sự kiện AI 2 tầng để kiểm thử cảnh báo realtime' })
  simulateAiEvent(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: IngestAiCameraEventDto,
    @Ip() ip: string,
  ) {
    return this.camerasService.ingestAiEvent(dto, undefined, user, ip);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'BGH cập nhật cấu hình Camera, ngưỡng AI và quyền xem Phụ huynh' })
  updateCamera(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Body() dto: UpdateCameraDto,
    @Ip() ip: string,
  ) {
    return this.camerasService.updateCamera(user, id, dto, ip);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'BGH xóa Camera khỏi hệ thống' })
  deleteCamera(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Ip() ip: string,
  ) {
    return this.camerasService.deleteCamera(user, id, ip);
  }

  @Post(':id/ping')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kiểm tra kết nối (Heartbeat) của Camera' })
  pingCamera(@CurrentUser() user: JwtUserPayload, @Param('id') id: string) {
    return this.camerasService.pingCamera(user, id);
  }

  @Post(':id/access-session')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mở phiên xem luồng Camera kèm kiểm tra quyền, khung giờ & Watermark NĐ 13' })
  createAccessSession(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Ip() ip: string,
  ) {
    return this.camerasService.createAccessSession(user, id, ip);
  }
}
