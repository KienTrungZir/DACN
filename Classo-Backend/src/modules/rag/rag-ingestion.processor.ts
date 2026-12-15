import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  RAG_INGESTION_QUEUE,
  RagIngestionJobData,
  RagIngestionService,
} from './rag-ingestion.service';

@Processor(RAG_INGESTION_QUEUE)
export class RagIngestionProcessor extends WorkerHost {
  private readonly logger = new Logger(RagIngestionProcessor.name);

  constructor(private readonly ingestionService: RagIngestionService) {
    super();
  }

  async process(job: Job<RagIngestionJobData>) {
    this.logger.log(
      `[BullMQ] Ingesting RAG document ${job.data.documentId} for school ${job.data.schoolId}`,
    );
    return this.ingestionService.processDocument(job.data.documentId, job.data.schoolId);
  }
}
