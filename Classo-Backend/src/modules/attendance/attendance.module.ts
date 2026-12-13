import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AttendanceController } from './attendance.controller';
import { AttendanceAlertProcessor } from './attendance.processor';
import { ATTENDANCE_ALERT_QUEUE, AttendanceService } from './attendance.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: ATTENDANCE_ALERT_QUEUE,
    }),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService, AttendanceAlertProcessor],
  exports: [AttendanceService],
})
export class AttendanceModule {}
