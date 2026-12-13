import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateSubjectDto } from '../dto/create-subject.dto';

@Injectable()
export class SubjectsService {
  constructor(private prisma: PrismaService) {}

  async findAll(schoolId: string, gradeLevel?: number) {
    const where: any = { schoolId };
    if (gradeLevel) {
      where.gradeLevel = Number(gradeLevel);
    }

    return this.prisma.subject.findMany({
      where,
      orderBy: [{ gradeLevel: 'asc' }, { name: 'asc' }],
    });
  }

  async create(schoolId: string, dto: CreateSubjectDto) {
    const existing = await this.prisma.subject.findFirst({
      where: {
        schoolId,
        code: dto.code,
        gradeLevel: dto.gradeLevel,
      },
    });

    if (existing) {
      throw new BadRequestException(`Môn học mã ${dto.code} khối ${dto.gradeLevel} đã tồn tại`);
    }

    return this.prisma.subject.create({
      data: {
        schoolId,
        name: dto.name,
        code: dto.code,
        gradeLevel: dto.gradeLevel,
      },
    });
  }
}
