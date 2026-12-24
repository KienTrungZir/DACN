import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  CreateChecklistItemDto,
  SaveClassTimetableDto,
  TimetableSlotDto,
} from './dto/save-timetable.dto';

export interface ClassChecklistItem {
  id: string;
  dayOfWeek: number;
  title: string;
  note?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface StoredTimetableSlot extends TimetableSlotDto {
  classId: string;
  className: string;
}

@Injectable()
export class TimetableService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getClassTimetable(schoolId: string, classId: string) {
    const cls = await this.prisma.class.findFirst({
      where: { id: classId, schoolId },
      select: { id: true, name: true, gradeLevel: true },
    });
    if (!cls) throw new NotFoundException('Không tìm thấy lớp học trong trường.');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { settings: true },
    });
    const settings = (school?.settings as Record<string, any>) ?? {};
    const timetables = (settings.timetables as Record<string, TimetableSlotDto[]>) ?? {};
    const slots = Array.isArray(timetables[classId]) ? timetables[classId] : [];

    return {
      classId: cls.id,
      className: cls.name,
      gradeLevel: cls.gradeLevel,
      slots: slots.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period),
    };
  }

  async saveClassTimetable(
    user: { userId: string; schoolId: string },
    classId: string,
    dto: SaveClassTimetableDto,
    ipAddress?: string,
  ) {
    const cls = await this.prisma.class.findFirst({
      where: { id: classId, schoolId: user.schoolId },
      select: { id: true, name: true },
    });
    if (!cls) throw new NotFoundException('Không tìm thấy lớp học trong trường.');

    // Kiểm tra trùng tiết (dayOfWeek + period)
    const seen = new Set<string>();
    for (const slot of dto.slots) {
      const key = `${slot.dayOfWeek}-${slot.period}`;
      if (seen.has(key)) {
        throw new BadRequestException(
          `Trùng lịch học tại Thứ ${slot.dayOfWeek}, Tiết ${slot.period}.`,
        );
      }
      seen.add(key);
    }

    const school = await this.prisma.school.findUnique({
      where: { id: user.schoolId },
      select: { settings: true },
    });
    const currentSettings = (school?.settings as Record<string, any>) ?? {};
    const currentTimetables =
      (currentSettings.timetables as Record<string, TimetableSlotDto[]>) ?? {};

    const sortedSlots = [...dto.slots].sort(
      (a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period,
    );

    const updatedSettings = {
      ...currentSettings,
      timetables: {
        ...currentTimetables,
        [classId]: sortedSlots,
      },
    };

    await this.prisma.school.update({
      where: { id: user.schoolId },
      data: { settings: updatedSettings as any },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'UPDATE_TIMETABLE',
      entityName: 'Class',
      entityId: classId,
      newValue: { className: cls.name, slotCount: sortedSlots.length },
      ipAddress,
    });

    return {
      classId: cls.id,
      className: cls.name,
      slots: sortedSlots,
    };
  }

  async getMySchedule(
    user: { userId: string; schoolId: string; role: Role },
    requestedStudentId?: string,
  ) {
    const school = await this.prisma.school.findUnique({
      where: { id: user.schoolId },
      select: { settings: true },
    });
    const settings = (school?.settings as Record<string, any>) ?? {};
    const timetables = (settings.timetables as Record<string, TimetableSlotDto[]>) ?? {};

    if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        include: { user: { select: { fullName: true } } },
      });
      if (!teacher) return { role: user.role, slots: [] };

      const classes = await this.prisma.class.findMany({
        where: { schoolId: user.schoolId },
        select: { id: true, name: true },
      });
      const classMap = new Map(classes.map((c) => [c.id, c.name]));

      const mySlots: StoredTimetableSlot[] = [];
      for (const [classId, slots] of Object.entries(timetables)) {
        if (!Array.isArray(slots)) continue;
        for (const s of slots) {
          if (
            s.teacherId === teacher.id ||
            (teacher.user?.fullName && s.teacherName.includes(teacher.user.fullName))
          ) {
            mySlots.push({
              ...s,
              classId,
              className: classMap.get(classId) ?? classId,
            });
          }
        }
      }
      mySlots.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period);
      return { role: user.role, teacherName: teacher.user?.fullName, slots: mySlots };
    }

    // STUDENT or PARENT -> resolve enrolled class(es)
    let studentIds: string[] = [];
    if (user.role === Role.STUDENT) {
      const stu = await this.prisma.student.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        select: { id: true },
      });
      if (stu) studentIds = [stu.id];
    } else if (user.role === Role.PARENT) {
      const rels = await this.prisma.parentStudentRelation.findMany({
        where: { parentId: user.userId, student: { schoolId: user.schoolId } },
        select: { studentId: true },
      });
      const allowedIds = rels.map((r) => r.studentId);
      studentIds =
        requestedStudentId && allowedIds.includes(requestedStudentId)
          ? [requestedStudentId]
          : allowedIds;
    }

    if (studentIds.length === 0) return { role: user.role, slots: [] };

    const enrollments = await this.prisma.classStudent.findMany({
      where: { studentId: { in: studentIds }, class: { schoolId: user.schoolId } },
      include: { class: { select: { id: true, name: true } } },
    });

    const mySlots: StoredTimetableSlot[] = [];
    for (const enr of enrollments) {
      const classSlots = timetables[enr.class.id] ?? [];
      for (const s of classSlots) {
        mySlots.push({
          ...s,
          classId: enr.class.id,
          className: enr.class.name,
        });
      }
    }

    mySlots.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period);
    return { role: user.role, slots: mySlots };
  }

  /** Lấy danh sách checklist đồ dùng riêng do GVCN/BGH tạo cho lớp */
  async getClassChecklist(schoolId: string, classId: string) {
    const cls = await this.prisma.class.findFirst({
      where: { id: classId, schoolId },
      select: { id: true, name: true },
    });
    if (!cls) throw new NotFoundException('Không tìm thấy lớp học trong trường.');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { settings: true },
    });
    const settings = (school?.settings as Record<string, any>) ?? {};
    const allChecklists = (settings.classChecklists as Record<string, ClassChecklistItem[]>) ?? {};
    const items = Array.isArray(allChecklists[classId]) ? allChecklists[classId] : [];
    return {
      classId: cls.id,
      className: cls.name,
      items: [...items].sort((a, b) => a.dayOfWeek - b.dayOfWeek),
    };
  }

  /** GVCN / BGH thêm mục nhắc đồ dùng học tập cho lớp */
  async addClassChecklistItem(
    user: { userId: string; schoolId: string; fullName?: string },
    classId: string,
    dto: CreateChecklistItemDto,
  ) {
    const cls = await this.prisma.class.findFirst({
      where: { id: classId, schoolId: user.schoolId },
      select: { id: true, name: true },
    });
    if (!cls) throw new NotFoundException('Không tìm thấy lớp học trong trường.');

    const school = await this.prisma.school.findUnique({
      where: { id: user.schoolId },
      select: { settings: true },
    });
    const currentSettings = (school?.settings as Record<string, any>) ?? {};
    const allChecklists =
      (currentSettings.classChecklists as Record<string, ClassChecklistItem[]>) ?? {};
    const existing = Array.isArray(allChecklists[classId]) ? allChecklists[classId] : [];

    const newItem: ClassChecklistItem = {
      id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dayOfWeek: dto.dayOfWeek,
      title: dto.title.trim(),
      note: dto.note?.trim() || undefined,
      createdBy: user.userId,
      createdByName: user.fullName || 'Giáo viên',
      createdAt: new Date().toISOString(),
    };

    const nextItems = [...existing, newItem];
    await this.prisma.school.update({
      where: { id: user.schoolId },
      data: {
        settings: {
          ...currentSettings,
          classChecklists: {
            ...allChecklists,
            [classId]: nextItems,
          },
        } as any,
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'ADD_SUPPLY_CHECKLIST',
      entityName: 'Class',
      entityId: classId,
      newValue: { className: cls.name, dayOfWeek: newItem.dayOfWeek, title: newItem.title },
    });

    return newItem;
  }

  /** GVCN / BGH xóa 1 mục nhắc đồ dùng của lớp */
  async deleteClassChecklistItem(
    user: { userId: string; schoolId: string },
    classId: string,
    itemId: string,
  ) {
    const school = await this.prisma.school.findUnique({
      where: { id: user.schoolId },
      select: { settings: true },
    });
    const currentSettings = (school?.settings as Record<string, any>) ?? {};
    const allChecklists =
      (currentSettings.classChecklists as Record<string, ClassChecklistItem[]>) ?? {};
    const existing = Array.isArray(allChecklists[classId]) ? allChecklists[classId] : [];
    const filtered = existing.filter((i) => i.id !== itemId);

    await this.prisma.school.update({
      where: { id: user.schoolId },
      data: {
        settings: {
          ...currentSettings,
          classChecklists: {
            ...allChecklists,
            [classId]: filtered,
          },
        } as any,
      },
    });

    return { deletedId: itemId };
  }
}
