import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsProcessor } from './notifications.processor';
import {
  NOTIFICATION_DISPATCH_QUEUE,
  NotificationsService,
} from './notifications.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: NOTIFICATION_DISPATCH_QUEUE }),
    AuditModule,
    RealtimeModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsProcessor],
  exports: [NotificationsService],
})
export class NotificationsModule {}
