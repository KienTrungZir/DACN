import {
  Body,
  Controller,
  Delete,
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
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateNotificationDto } from './dto/create-notification.dto';
import {
  RegisterDeviceTokenDto,
  UnregisterDeviceTokenDto,
} from './dto/register-device-token.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications — Hộp thư Thông báo đẩy')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Gửi thông báo đẩy (Toàn trường, Khối, Lớp hoặc Cá nhân)' })
  create(@Req() req: any, @Body() dto: CreateNotificationDto) {
    const ipAddress =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.notificationsService.create(req.user, dto, ipAddress);
  }

  @Get('recipients')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lấy danh sách đối tượng & số lượng người nhận thực tế từ CSDL' })
  getRecipients(@Req() req: any) {
    return this.notificationsService.getRecipientsSummary(req.user);
  }

  @Get('inbox')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Lấy hộp thư thông báo của người dùng hiện tại' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getInbox(
    @Req() req: any,
    @Query('category') category?: string,
    @Query('unreadOnly') unreadOnly?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationsService.getInbox(req.user, {
      category,
      unreadOnly: unreadOnly === 'true',
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('sent')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Lịch sử thông báo đã gửi kèm số lượt đọc' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getSent(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationsService.getSentHistory(req.user, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('devices/register')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Đăng ký FCM/APNs Push Device Token cho thiết bị di động' })
  registerDevice(@Req() req: any, @Body() dto: RegisterDeviceTokenDto) {
    return this.notificationsService.registerDeviceToken(req.user, dto);
  }

  @Delete('devices/unregister')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Hủy đăng ký FCM/APNs Push Device Token khi đăng xuất' })
  unregisterDevice(@Req() req: any, @Body() dto: UnregisterDeviceTokenDto) {
    return this.notificationsService.unregisterDeviceToken(req.user, dto.token);
  }

  @Get('devices')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Danh sách thiết bị đang bật nhận Push Notification của tôi' })
  listMyDevices(@Req() req: any) {
    return this.notificationsService.listMyDevices(req.user);
  }

  @Patch('read-all')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Đánh dấu tất cả thông báo trong hộp thư là đã đọc' })
  markAllAsRead(@Req() req: any) {
    return this.notificationsService.markAllAsRead(req.user);
  }

  @Patch(':id/read')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Đánh dấu 1 thông báo là đã đọc' })
  markAsRead(@Req() req: any, @Param('id') id: string) {
    return this.notificationsService.markAsRead(req.user, id);
  }

  @Patch(':id/acknowledge')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Phụ huynh bấm "Đã đọc và xác nhận" cho thông báo quan trọng' })
  acknowledge(@Req() req: any, @Param('id') id: string) {
    const ipAddress =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.notificationsService.acknowledge(req.user, id, ipAddress);
  }

  @Get(':id/receipts')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Xem danh sách phụ huynh đã xác nhận / chưa xem thông báo' })
  getReceipts(@Req() req: any, @Param('id') id: string) {
    return this.notificationsService.getReceipts(req.user, id);
  }

  @Post(':id/remind')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Gửi nhắc lại tới các phụ huynh chưa xác nhận thông báo' })
  remind(@Req() req: any, @Param('id') id: string) {
    return this.notificationsService.remindUnacknowledged(req.user, id);
  }
}
