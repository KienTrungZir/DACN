import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { AcademicModule } from './modules/academic/academic.module';
import { StudentsModule } from './modules/students/students.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { LeaveRequestsModule } from './modules/leave-requests/leave-requests.module';
import { GradesModule } from './modules/grades/grades.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { FeedModule } from './modules/feed/feed.module';
import { TimetableModule } from './modules/timetable/timetable.module';
import { ChatModule } from './modules/chat/chat.module';
import { LearningModule } from './modules/learning/learning.module';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT || 6379),
        maxRetriesPerRequest: null,
      },
    }),
    PrismaModule,
    AuditModule,
    RealtimeModule,
    AuthModule,
    AcademicModule,
    StudentsModule,
    AttendanceModule,
    LeaveRequestsModule,
    GradesModule,
    NotificationsModule,
    FeedModule,
    TimetableModule,
    ChatModule,
    LearningModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
