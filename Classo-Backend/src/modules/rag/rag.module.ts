import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AcademicModule } from '../academic/academic.module';
import { AttendanceModule } from '../attendance/attendance.module';
import { AuditModule } from '../audit/audit.module';
import { GradesModule } from '../grades/grades.module';
import { LearningModule } from '../learning/learning.module';
import { LeaveRequestsModule } from '../leave-requests/leave-requests.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TimetableModule } from '../timetable/timetable.module';
import { PiiMaskerService } from './pii-masker.service';
import { RagChunkerService } from './rag-chunker.service';
import { RagController } from './rag.controller';
import { RagEmbeddingService } from './rag-embedding.service';
import { RagIngestionProcessor } from './rag-ingestion.processor';
import { RAG_INGESTION_QUEUE, RagIngestionService } from './rag-ingestion.service';
import { RagLlmService } from './rag-llm.service';
import { RagRetrievalService } from './rag-retrieval.service';
import { RagService } from './rag.service';
import { RagToolsService } from './rag-tools.service';

@Module({
  imports: [
    AuditModule,
    AcademicModule,
    AttendanceModule,
    GradesModule,
    LearningModule,
    LeaveRequestsModule,
    NotificationsModule,
    TimetableModule,
    BullModule.registerQueue({ name: RAG_INGESTION_QUEUE }),
  ],
  controllers: [RagController],
  providers: [
    PiiMaskerService,
    RagChunkerService,
    RagEmbeddingService,
    RagLlmService,
    RagIngestionService,
    RagIngestionProcessor,
    RagRetrievalService,
    RagToolsService,
    RagService,
  ],
  exports: [RagService, RagIngestionService, RagRetrievalService, RagToolsService, PiiMaskerService],
})
export class RagModule {}
