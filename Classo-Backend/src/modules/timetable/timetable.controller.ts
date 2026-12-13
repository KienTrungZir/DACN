import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SaveClassTimetableDto } from './dto/save-timetable.dto';
import { TimetableService } from './timetable.service';

@ApiTags('Timetable — Thời khóa biểu lớp & cá nhân')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('timetable')
export class TimetableController {
  constructor(private readonly timetableService: TimetableService) {}

  @Get('my-schedule')
  @Roles(Role.TEACHER, Role.STUDENT, Role.PARENT, Role.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Tra cứu thời khóa biểu cá nhân (GV, Học sinh hoặc con của Phụ huynh)' })
  getMySchedule(@Req() req: any) {
    return this.timetableService.getMySchedule(req.user);
  }

  @Get('class/:classId')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.STUDENT)
  @ApiOperation({ summary: 'Xem thời khóa biểu tuần của một lớp học' })
  getClassTimetable(@Req() req: any, @Param('classId') classId: string) {
    return this.timetableService.getClassTimetable(req.user.schoolId, classId);
  }

  @Put('class/:classId')
  @Roles(Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'BGH cập nhật thời khóa biểu tuần của lớp học' })
  saveClassTimetable(
    @Req() req: any,
    @Param('classId') classId: string,
    @Body() dto: SaveClassTimetableDto,
  ) {
    const ipAddress =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.timetableService.saveClassTimetable(req.user, classId, dto, ipAddress);
  }
}
