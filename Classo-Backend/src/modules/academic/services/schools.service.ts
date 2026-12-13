import { Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceStatus, LeaveStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { UpdateSchoolDto } from '../dto/update-school.dto';

@Injectable()
export class SchoolsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getCurrentSchool(schoolId: string) {
    const [school, academicYears] = await Promise.all([
      this.prisma.school.findUnique({ where: { id: schoolId } }),
      this.prisma.academicYear.findMany({
        where: { schoolId },
        include: { semesters: { orderBy: { startDate: 'asc' } } },
        orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
      }),
    ]);

    if (!school) {
      throw new NotFoundException('Không tìm thấy thông tin trường học');
    }

    return {
      ...school,
      academicYears,
    };
  }

  async updateCurrentSchool(
    user: { userId: string; schoolId: string },
    dto: UpdateSchoolDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.school.findUnique({
      where: { id: user.schoolId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy thông tin trường học');
    }

    const updated = await this.prisma.school.update({
      where: { id: user.schoolId },
      data: {
        name: dto.name ?? existing.name,
        address: dto.address !== undefined ? dto.address : existing.address,
        phone: dto.phone !== undefined ? dto.phone : existing.phone,
        email: dto.email !== undefined ? dto.email : existing.email,
        logoUrl: dto.logoUrl !== undefined ? dto.logoUrl : existing.logoUrl,
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'UPDATE_SCHOOL_SETTINGS',
      entityName: 'School',
      entityId: user.schoolId,
      oldValue: {
        name: existing.name,
        address: existing.address,
        phone: existing.phone,
        email: existing.email,
      },
      newValue: {
        name: updated.name,
        address: updated.address,
        phone: updated.phone,
        email: updated.email,
      },
      ipAddress,
    });

    return updated;
  }

  async getDashboardOverview(schoolId: string) {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayUtc = new Date(`${todayStr}T00:00:00.000Z`);

    const [
      school,
      currentYear,
      totalClasses,
      unassignedClasses,
      totalTeachers,
      totalStudents,
      totalSubjects,
      pendingLeaves,
      todayAttendances,
      recentAuditLogs,
    ] = await Promise.all([
      this.prisma.school.findUnique({ where: { id: schoolId } }),
      this.prisma.academicYear.findFirst({
        where: { schoolId },
        include: { semesters: { orderBy: { startDate: 'asc' } } },
        orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
      }),
      this.prisma.class.count({ where: { schoolId } }),
      this.prisma.class.count({ where: { schoolId, homeroomTeacherId: null } }),
      this.prisma.teacher.count({ where: { schoolId } }),
      this.prisma.student.count({ where: { schoolId } }),
      this.prisma.subject.count({ where: { schoolId } }),
      this.prisma.leaveRequest.count({
        where: { schoolId, status: LeaveStatus.PENDING },
      }),
      this.prisma.attendanceRecord.findMany({
        where: { schoolId, date: todayUtc },
        select: { status: true },
      }),
      this.prisma.auditLog.findMany({
        where: { schoolId },
        include: { user: { select: { fullName: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
    ]);

    const presentToday = todayAttendances.filter(
      (r) => r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.LATE,
    ).length;
    const absentToday = todayAttendances.filter(
      (r) =>
        r.status === AttendanceStatus.EXCUSED_ABSENCE ||
        r.status === AttendanceStatus.UNEXCUSED_ABSENCE,
    ).length;
    const attendanceRate =
      todayAttendances.length > 0
        ? Math.round((presentToday / todayAttendances.length) * 1000) / 10
        : null;

    return {
      school,
      currentYear,
      kpis: {
        totalClasses,
        unassignedClasses,
        totalTeachers,
        totalStudents,
        totalSubjects,
        pendingLeaves,
        recordedTodayCount: todayAttendances.length,
        presentToday,
        absentToday,
        attendanceRate,
      },
      recentAuditLogs: recentAuditLogs.map((l) => ({
        id: l.id,
        action: l.action,
        entityName: l.entityName,
        actorName: l.user?.fullName ?? 'Hệ thống',
        createdAt: l.createdAt,
        ipAddress: l.ipAddress,
      })),
    };
  }
}
