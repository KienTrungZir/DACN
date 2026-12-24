import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { TuitionController } from './tuition.controller';
import { TuitionService } from './tuition.service';

@Module({
  imports: [PrismaModule, AuditModule, RealtimeModule],
  controllers: [TuitionController],
  providers: [TuitionService],
  exports: [TuitionService],
})
export class TuitionModule {}
