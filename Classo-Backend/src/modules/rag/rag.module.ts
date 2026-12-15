import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { PiiMaskerService } from './pii-masker.service';
import { RagChunkerService } from './rag-chunker.service';
import { RagController } from './rag.controller';
import { RagEmbeddingService } from './rag-embedding.service';
import { RagIngestionProcessor } from './rag-ingestion.processor';
import { RAG_INGESTION_QUEUE, RagIngestionService } from './rag-ingestion.service';
import { RagLlmService } from './rag-llm.service';
import { RagRetrievalService } from './rag-retrieval.service';
import { RagService } from './rag.service';

@Module({
  imports: [
    AuditModule,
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
    RagService,
  ],
  exports: [RagService, RagIngestionService, RagRetrievalService, PiiMaskerService],
})
export class RagModule {}
