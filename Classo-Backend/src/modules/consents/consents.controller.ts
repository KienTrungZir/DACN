import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ConsentsService } from './consents.service';
import { CreateConsentFormDto, RespondConsentDto } from './dto/consent.dto';

@ApiTags('Consents — Phiếu đồng ý điện tử')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('consents')
export class ConsentsController {
  constructor(private readonly consentsService: ConsentsService) {}

  @Post()
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'BGH / GVCN tạo phiếu đồng ý điện tử mới' })
  async create(@CurrentUser() user: JwtUserPayload, @Body() dto: CreateConsentFormDto) {
    const data = await this.consentsService.create(user, dto);
    return { success: true, message: 'Đã tạo phiếu đồng ý điện tử', data };
  }

  @Get()
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Danh sách phiếu đồng ý kèm thống kê đã phản hồi / chưa phản hồi' })
  async listForStaff(@CurrentUser() user: JwtUserPayload) {
    const data = await this.consentsService.listForStaff(user);
    return { success: true, data };
  }

  @Get('my-children')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh xem các phiếu đồng ý áp dụng cho con & lịch sử đã ký' })
  async listForParent(@CurrentUser() user: JwtUserPayload) {
    const data = await this.consentsService.listForParent(user);
    return { success: true, data };
  }

  @Get(':id/responses')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Xem chi tiết ai đã đồng ý / từ chối / chưa phản hồi' })
  async getResponses(@CurrentUser() user: JwtUserPayload, @Param('id') id: string) {
    const data = await this.consentsService.getFormResponses(user, id);
    return { success: true, data };
  }

  @Post(':id/respond')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh gửi phản hồi Đồng ý / Không đồng ý' })
  async respond(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Body() dto: RespondConsentDto,
    @Req() req: any,
  ) {
    const ipAddress =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    const data = await this.consentsService.respond(user, id, dto, ipAddress);
    return { success: true, message: 'Đã ghi nhận xác nhận phiếu đồng ý', data };
  }

  @Post(':id/remind')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Nhắc lại phụ huynh chưa phản hồi phiếu đồng ý' })
  async remind(@CurrentUser() user: JwtUserPayload, @Param('id') id: string) {
    const data = await this.consentsService.remindPending(user, id);
    return { success: true, data };
  }

  @Patch(':id/toggle-status')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Đóng / mở lại phiếu đồng ý' })
  async toggleStatus(@CurrentUser() user: JwtUserPayload, @Param('id') id: string) {
    const data = await this.consentsService.closeForm(user, id);
    return { success: true, data };
  }
}
