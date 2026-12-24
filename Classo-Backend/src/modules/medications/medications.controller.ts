import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  CreateMedicationLogDto,
  CreateMedicationRequestDto,
  ReviewMedicationDto,
} from './dto/medication.dto';
import { MedicationsService } from './medications.service';

@ApiTags('Medications — Y tế học đường & Phiếu dặn thuốc')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('medications')
export class MedicationsController {
  constructor(private readonly medicationsService: MedicationsService) {}

  @Post()
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh gửi phiếu dặn thuốc (bắt buộc ngày bắt đầu, kết thúc & ảnh đơn thuốc)' })
  async submit(@CurrentUser() user: JwtUserPayload, @Body() dto: CreateMedicationRequestDto) {
    const data = await this.medicationsService.submit(user, dto);
    return { success: true, message: 'Đã gửi phiếu dặn thuốc tới bộ phận Y tế trường', data };
  }

  @Get('my-children')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh xem phiếu dặn thuốc & lịch sử đã cho uống của con' })
  async listForParent(@CurrentUser() user: JwtUserPayload) {
    const data = await this.medicationsService.listForParent(user);
    return { success: true, data };
  }

  @Get('inbox')
  @Roles(Role.SCHOOL_NURSE, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiQuery({ name: 'status', required: false })
  @ApiOperation({ summary: 'Y tế trường / BGH / GVCN xem danh sách phiếu dặn thuốc' })
  async listInbox(
    @CurrentUser() user: JwtUserPayload,
    @Query('status') status?: string,
  ) {
    const data = await this.medicationsService.listInbox(user, status);
    return { success: true, data };
  }

  @Patch(':id/review')
  @Roles(Role.SCHOOL_NURSE, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Y tế trường / BGH phê duyệt hoặc từ chối phiếu dặn thuốc' })
  async review(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Body() dto: ReviewMedicationDto,
    @Req() req: any,
  ) {
    const ipAddress =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    const data = await this.medicationsService.review(user, id, dto, ipAddress);
    return { success: true, message: 'Đã cập nhật trạng thái duyệt phiếu dặn thuốc', data };
  }

  @Post(':id/logs')
  @Roles(Role.SCHOOL_NURSE, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Ghi nhận đã cho học sinh uống thuốc theo cữ' })
  async recordLog(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Body() dto: CreateMedicationLogDto,
  ) {
    const data = await this.medicationsService.recordAdministration(user, id, dto);
    return { success: true, message: 'Đã ghi nhận lịch sử cho học sinh uống thuốc', data };
  }
}
