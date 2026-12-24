import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  BankWebhookPayloadDto,
  BulkCreateTuitionDto,
  UpdateBankConfigDto,
  VerifyManualPaymentDto,
} from './dto/tuition.dto';
import { TuitionService } from './tuition.service';

@ApiTags('Tuition — Học phí & Đối soát Ngân hàng')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tuition')
export class TuitionController {
  constructor(private readonly tuitionService: TuitionService) {}

  @Post('invoices/bulk')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'BGH / Kế toán tạo khoản thu học phí theo lớp hoặc học sinh' })
  async createBulk(@CurrentUser() user: JwtUserPayload, @Body() dto: BulkCreateTuitionDto) {
    const data = await this.tuitionService.createBulkInvoices(user, dto);
    return { success: true, message: `Đã tạo ${data.createdCount} hóa đơn học phí`, data };
  }

  @Get('invoices')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiQuery({ name: 'status', required: false })
  @ApiOperation({ summary: 'BGH / Kế toán xem toàn bộ công nợ và lịch sử đối soát' })
  async listAdmin(
    @CurrentUser() user: JwtUserPayload,
    @Query('status') status?: string,
  ) {
    const data = await this.tuitionService.listForAdmin(user, status);
    return { success: true, data };
  }

  @Get('my-children')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Phụ huynh xem hóa đơn của con & mã VietQR động (chỉ xem, không tự gạch nợ)' })
  async listForParent(@CurrentUser() user: JwtUserPayload) {
    const data = await this.tuitionService.listForParent(user);
    return { success: true, data };
  }

  @Patch('invoices/:id/verify-payment')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Kế toán / BGH xác nhận đã đối soát thanh toán thủ công' })
  async verifyManual(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string,
    @Body() dto: VerifyManualPaymentDto,
    @Req() req: any,
  ) {
    const ipAddress =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    const data = await this.tuitionService.verifyManualPayment(user, id, dto, ipAddress);
    return { success: true, message: 'Đã ghi nhận đối soát thanh toán học phí', data };
  }

  @Get('bank-config')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Xem cấu hình tài khoản ngân hàng VietQR của trường' })
  async getBankConfig(@CurrentUser() user: JwtUserPayload) {
    const data = await this.tuitionService.getBankConfig(user.schoolId);
    return { success: true, data };
  }

  @Put('bank-config')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Cập nhật tài khoản ngân hàng nhận học phí VietQR của trường' })
  async updateBankConfig(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: UpdateBankConfigDto,
  ) {
    const data = await this.tuitionService.updateBankConfig(user, dto);
    return { success: true, message: 'Đã lưu cấu hình tài khoản ngân hàng VietQR', data };
  }

  @Public()
  @Post('webhook/:provider')
  @ApiOperation({ summary: 'Webhook đối soát ngân hàng tự động (SePay / payOS / Casso)' })
  async bankWebhook(
    @Param('provider') provider: string,
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-webhook-secret') webhookSecretHeader: string | undefined,
    @Body() payload: BankWebhookPayloadDto,
  ) {
    const data = await this.tuitionService.handleBankWebhook(
      provider,
      authHeader || webhookSecretHeader,
      payload,
    );
    return { success: true, data };
  }
}
