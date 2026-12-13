import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { STUDENT_IMPORT_QUEUE, StudentsExcelService } from './students-excel.service';
import { StudentsImportProcessor } from './students-import.processor';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: STUDENT_IMPORT_QUEUE,
    }),
  ],
  controllers: [StudentsController],
  providers: [StudentsService, StudentsExcelService, StudentsImportProcessor],
  exports: [StudentsService, StudentsExcelService],
})
export class StudentsModule {}
