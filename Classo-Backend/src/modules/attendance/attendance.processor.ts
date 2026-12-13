import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  ATTENDANCE_ALERT_QUEUE,
  AttendanceAlertJobData,
  AttendanceService,
} from './attendance.service';

@Processor(ATTENDANCE_ALERT_QUEUE)
export class AttendanceAlertProcessor extends WorkerHost {
  private readonly logger = new Logger(AttendanceAlertProcessor.name);

  constructor(private readonly attendanceService: AttendanceService) {
    super();
  }

  async process(job: Job<AttendanceAlertJobData>) {
    this.logger.log(
      `Persisting ${job.data.alerts.length} attendance alerts for class ${job.data.className}`,
    );
    await this.attendanceService.persistAttendanceNotifications(job.data);
    return { sent: job.data.alerts.length };
  }
}
