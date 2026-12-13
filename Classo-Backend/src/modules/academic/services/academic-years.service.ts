import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateAcademicYearDto } from '../dto/create-academic-year.dto';

@Injectable()
export class AcademicYearsService {
  constructor(private prisma: PrismaService) {}

  async findAll(schoolId: string) {
    return this.prisma.academicYear.findMany({
      where: { schoolId },
      include: {
        semesters: {
          orderBy: { startDate: 'asc' },
        },
        _count: {
          select: { classes: true },
        },
      },
      orderBy: { startDate: 'desc' },
    });
  }

  async findCurrent(schoolId: string) {
    const current = await this.prisma.academicYear.findFirst({
      where: { schoolId, isCurrent: true },
      include: {
        semesters: true,
      },
    });

    if (!current) {
      // Nếu chưa có năm hiện tại, lấy năm mới nhất
      return this.prisma.academicYear.findFirst({
        where: { schoolId },
        include: { semesters: true },
        orderBy: { startDate: 'desc' },
      });
    }

    return current;
  }

  async create(schoolId: string, dto: CreateAcademicYearDto) {
    const existing = await this.prisma.academicYear.findFirst({
      where: { schoolId, name: dto.name },
    });

    if (existing) {
      throw new BadRequestException(`Niên khóa ${dto.name} đã tồn tại trong trường`);
    }

    const academicYear = await this.prisma.academicYear.create({
      data: {
        schoolId,
        name: dto.name,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        isCurrent: false,
      },
    });

    // Mặc định tự động tạo 2 Học kỳ cho niên khóa mới
    await this.prisma.semester.createMany({
      data: [
        {
          academicYearId: academicYear.id,
          name: 'Học kỳ 1',
          startDate: new Date(dto.startDate),
          endDate: new Date(new Date(dto.startDate).setMonth(new Date(dto.startDate).getMonth() + 4)),
          isCurrent: true,
        },
        {
          academicYearId: academicYear.id,
          name: 'Học kỳ 2',
          startDate: new Date(new Date(dto.startDate).setMonth(new Date(dto.startDate).getMonth() + 4)),
          endDate: new Date(dto.endDate),
          isCurrent: false,
        },
      ],
    });

    return academicYear;
  }

  async setCurrent(schoolId: string, yearId: string) {
    const year = await this.prisma.academicYear.findFirst({
      where: { id: yearId, schoolId },
    });

    if (!year) {
      throw new NotFoundException('Không tìm thấy niên khóa');
    }

    // Reset tất cả các năm khác thành false
    await this.prisma.academicYear.updateMany({
      where: { schoolId },
      data: { isCurrent: false },
    });

    // Đặt năm này là current
    return this.prisma.academicYear.update({
      where: { id: yearId },
      data: { isCurrent: true },
    });
  }

  async setCurrentSemester(schoolId: string, semesterId: string) {
    const semester = await this.prisma.semester.findFirst({
      where: { id: semesterId, academicYear: { schoolId } },
      include: { academicYear: true },
    });
    if (!semester) {
      throw new NotFoundException('Không tìm thấy học kỳ thuộc trường này');
    }

    await this.prisma.academicYear.updateMany({
      where: { schoolId },
      data: { isCurrent: false },
    });
    await this.prisma.academicYear.update({
      where: { id: semester.academicYearId },
      data: { isCurrent: true },
    });
    await this.prisma.semester.updateMany({
      where: { academicYear: { schoolId } },
      data: { isCurrent: false },
    });
    return this.prisma.semester.update({
      where: { id: semesterId },
      data: { isCurrent: true },
    });
  }
}
