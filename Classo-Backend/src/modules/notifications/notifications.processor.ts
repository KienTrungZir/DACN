import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  NOTIFICATION_DISPATCH_QUEUE,
  NotificationDispatchJobData,
  NotificationsService,
} from './notifications.service';

@Processor(NOTIFICATION_DISPATCH_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly notificationsService: NotificationsService) {
    super();
  }

  async process(job: Job<NotificationDispatchJobData>) {
    this.logger.log(
      `Dispatching notification ${job.data.notificationId} (${job.data.metadata.targetScope})`,
    );
    return this.notificationsService.dispatchRealtimeNotification(job.data);
  }
}
