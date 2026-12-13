import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AcademicYearsController } from './controllers/academic-years.controller';
import { AssignmentsController } from './controllers/assignments.controller';
import { ClassesController } from './controllers/classes.controller';
import { SchoolsController } from './controllers/schools.controller';
import { SubjectsController } from './controllers/subjects.controller';
import { TeachersController } from './controllers/teachers.controller';
import { AcademicYearsService } from './services/academic-years.service';
import { AssignmentsService } from './services/assignments.service';
import { ClassesService } from './services/classes.service';
import { SchoolsService } from './services/schools.service';
import { SubjectsService } from './services/subjects.service';
import { TeachersService } from './services/teachers.service';

@Module({
  imports: [AuditModule],
  controllers: [
    SchoolsController,
    ClassesController,
    AcademicYearsController,
    SubjectsController,
    TeachersController,
    AssignmentsController,
  ],
  providers: [
    SchoolsService,
    ClassesService,
    AcademicYearsService,
    SubjectsService,
    TeachersService,
    AssignmentsService,
  ],
  exports: [
    SchoolsService,
    ClassesService,
    AcademicYearsService,
    SubjectsService,
    TeachersService,
    AssignmentsService,
  ],
})
export class AcademicModule {}
