import { Module } from '@nestjs/common';
import { AcademicYearsController } from './controllers/academic-years.controller';
import { AssignmentsController } from './controllers/assignments.controller';
import { ClassesController } from './controllers/classes.controller';
import { SubjectsController } from './controllers/subjects.controller';
import { TeachersController } from './controllers/teachers.controller';
import { AcademicYearsService } from './services/academic-years.service';
import { AssignmentsService } from './services/assignments.service';
import { ClassesService } from './services/classes.service';
import { SubjectsService } from './services/subjects.service';
import { TeachersService } from './services/teachers.service';

@Module({
  controllers: [
    ClassesController,
    AcademicYearsController,
    SubjectsController,
    TeachersController,
    AssignmentsController,
  ],
  providers: [
    ClassesService,
    AcademicYearsService,
    SubjectsService,
    TeachersService,
    AssignmentsService,
  ],
  exports: [
    ClassesService,
    AcademicYearsService,
    SubjectsService,
    TeachersService,
    AssignmentsService,
  ],
})
export class AcademicModule {}
