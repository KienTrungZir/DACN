import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateMealCutDto, UpdateWeeklyMenuDto, UpsertDietaryProfileDto } from './dto/meals.dto';
import { MealsService } from './meals.service';

@ApiTags('Meals — Thực đơn Bán trú, Cắt cơm & Dị ứng')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('meals')
export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  @Get('weekly')
  @Roles(Role.PARENT)
  @ApiOperation({
    summary: 'Phụ huynh xem thực đơn tuần, trạng thái cắt cơm (khóa sau 08:00) & hồ sơ dị ứng của con',
  })
  async getWeekly(@CurrentUser() user: JwtUserPayload) {
    const data = await this.mealsService.getWeeklyForParent(user);
    return { success: true, data };
  }

  @Post('cut')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Báo cắt cơm bán trú 1-chạm (bắt buộc trước 08:00 với ngày hôm nay)' })
  async requestCut(@CurrentUser() user: JwtUserPayload, @Body() dto: CreateMealCutDto) {
    const data = await this.mealsService.requestMealCut(user, dto);
    return { success: true, message: 'Đã ghi nhận báo cắt cơm bán trú (-35.000đ)', data };
  }

  @Delete('cut/:id')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Hủy báo cắt cơm (trước 08:00 nếu là ngày hôm nay)' })
  async cancelCut(@CurrentUser() user: JwtUserPayload, @Param('id') id: string) {
    const data = await this.mealsService.cancelMealCut(user, id);
    return { success: true, message: 'Đã hủy đăng ký cắt cơm', data };
  }

  @Put('allergy/:studentId')
  @Roles(Role.PARENT)
  @ApiOperation({ summary: 'Cập nhật hồ sơ dị ứng thực phẩm của con đồng bộ cho Nhà bếp & GVCN' })
  async upsertAllergy(
    @CurrentUser() user: JwtUserPayload,
    @Param('studentId') studentId: string,
    @Body() dto: UpsertDietaryProfileDto,
  ) {
    const data = await this.mealsService.upsertDietaryProfile(user, studentId, dto);
    return { success: true, message: 'Đã đồng bộ hồ sơ dị ứng tới Nhà bếp & GVCN', data };
  }

  @Get('kitchen-summary')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.SCHOOL_NURSE)
  @ApiQuery({ name: 'date', required: false, description: 'YYYY-MM-DD' })
  @ApiOperation({ summary: 'BGH / GVCN / Y tế xem danh sách cắt cơm chốt bếp & học sinh dị ứng' })
  async kitchenSummary(@CurrentUser() user: JwtUserPayload, @Query('date') date?: string) {
    const data = await this.mealsService.getKitchenSummary(user, date);
    return { success: true, data };
  }

  @Get('menu')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.SCHOOL_NURSE, Role.PARENT)
  @ApiOperation({ summary: 'Lấy cấu hình thực đơn bán trú tuần hiện tại của trường' })
  async getMenu(@CurrentUser() user: JwtUserPayload) {
    const data = await this.mealsService.getWeeklyMenu(user.schoolId);
    return { success: true, data };
  }

  @Put('menu')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'BGH / Nhà bếp cập nhật thực đơn bán trú Thứ 2 – Thứ 6' })
  async updateMenu(@CurrentUser() user: JwtUserPayload, @Body() dto: UpdateWeeklyMenuDto) {
    const data = await this.mealsService.updateWeeklyMenu(user, dto.menu as any);
    return { success: true, message: 'Đã lưu thực đơn bán trú tuần thành công', data };
  }
}
