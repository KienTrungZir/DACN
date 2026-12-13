import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuditService } from './audit.service';

@ApiTags('Audit Logs - Nhật ký Kiểm toán Bảo mật')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Roles(Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'BGH xem nhật ký sửa điểm, khóa sổ, duyệt đơn, xuất Excel toàn trường' })
  @ApiQuery({ name: 'action', required: false, example: 'UPDATE_GRADE' })
  @ApiQuery({ name: 'entityName', required: false, example: 'GradeEntry' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 25 })
  async findAll(
    @CurrentUser('schoolId') schoolId: string,
    @Query('action') action?: string,
    @Query('entityName') entityName?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const data = await this.auditService.findAll(schoolId, { action, entityName, page, limit });
    return { success: true, data };
  }
}
