import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ValidatedStudentImportRow } from './dto/import-students.dto';
import { STUDENT_IMPORT_QUEUE, StudentsExcelService } from './students-excel.service';

export interface StudentImportJobPayload {
  schoolId: string;
  userId: string;
  rows: ValidatedStudentImportRow[];
  skipDuplicates: boolean;
  ipAddress?: string;
}

@Processor(STUDENT_IMPORT_QUEUE)
export class StudentsImportProcessor extends WorkerHost {
  private readonly logger = new Logger(StudentsImportProcessor.name);

  constructor(private readonly studentsExcelService: StudentsExcelService) {
    super();
  }

  async process(job: Job<StudentImportJobPayload>) {
    const { schoolId, userId, rows, skipDuplicates, ipAddress } = job.data;
    this.logger.log(`Processing bulk import job ${job.id} (${rows.length} students) for school ${schoolId}`);

    return this.studentsExcelService.executeBatchImport(
      schoolId,
      userId,
      rows,
      skipDuplicates,
      ipAddress,
      async (percent) => {
        await job.updateProgress(percent);
      },
    );
  }
}
