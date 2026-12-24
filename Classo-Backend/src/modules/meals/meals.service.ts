import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateMealCutDto, UpsertDietaryProfileDto } from './dto/meals.dto';

export interface DailyMenuItem {
  dayOfWeek: number;
  dayLabel: string;
  lunchMain: string;
  lunchSide: string;
  lunchSoup: string;
  fruit: string;
  afternoonSnack: string;
  allergenTags: string[];
}

export const DEFAULT_WEEKLY_MENU: DailyMenuItem[] = [
  {
    dayOfWeek: 2,
    dayLabel: 'Thứ 2',
    lunchMain: 'Gà kho gừng',
    lunchSide: 'Đậu phụ sốt cà chua',
    lunchSoup: 'Canh rau cải thịt băm',
    fruit: 'Chuối tiêu',
    afternoonSnack: 'Sữa tươi TH True Milk (14:35)',
    allergenTags: ['Sữa bò'],
  },
  {
    dayOfWeek: 3,
    dayLabel: 'Thứ 3',
    lunchMain: 'Cá thu sốt cà chua (lọc xương kỹ)',
    lunchSide: 'Trứng rán ngải cứu',
    lunchSoup: 'Canh bí đỏ hầm xương',
    fruit: 'Dưa hấu',
    afternoonSnack: 'Sữa chua nha đam (14:35)',
    allergenTags: ['Hải sản / Cá', 'Trứng', 'Sữa bò'],
  },
  {
    dayOfWeek: 4,
    dayLabel: 'Thứ 4',
    lunchMain: 'Bò hầm khoai tây cà rốt',
    lunchSide: 'Su su xào tỏi',
    lunchSoup: 'Canh mồng tơi tôm khô',
    fruit: 'Cam sành',
    afternoonSnack: 'Bánh bông lan + Sữa đậu nành (14:35)',
    allergenTags: ['Hải sản / Cá', 'Trứng', 'Đậu nành'],
  },
  {
    dayOfWeek: 5,
    dayLabel: 'Thứ 5',
    lunchMain: 'Tôm rim thịt ba chỉ',
    lunchSide: 'Bắp cải luộc',
    lunchSoup: 'Canh chua cá lóc lọc xương',
    fruit: 'Táo đỏ',
    afternoonSnack: 'Cháo thịt bằm cà rốt (14:35)',
    allergenTags: ['Hải sản / Cá'],
  },
  {
    dayOfWeek: 6,
    dayLabel: 'Thứ 6',
    lunchMain: 'Sườn xào chua ngọt',
    lunchSide: 'Đậu cô ve xào thịt',
    lunchSoup: 'Canh rau ngót thịt băm',
    fruit: 'Ổi ngọt',
    afternoonSnack: 'Sữa tươi + Bánh quy bơ (14:35)',
    allergenTags: ['Sữa bò', 'Gluten / Lúa mì'],
  },
];

const MEAL_PRICE_VND = 35000;
const CUTOFF_HOUR_VN = 8;

@Injectable()
export class MealsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  /** Lấy ngày & giờ hiện tại theo múi giờ Việt Nam (UTC+7) */
  getVietnamNow(referenceNow: Date = new Date()): {
    dateStr: string;
    hour: number;
    minute: number;
    isPastCutoff: boolean;
  } {
    const vnMs = referenceNow.getTime() + 7 * 60 * 60 * 1000;
    const vn = new Date(vnMs);
    const y = vn.getUTCFullYear();
    const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
    const d = String(vn.getUTCDate()).padStart(2, '0');
    const hour = vn.getUTCHours();
    const minute = vn.getUTCMinutes();
    return {
      dateStr: `${y}-${m}-${d}`,
      hour,
      minute,
      isPastCutoff: hour >= CUTOFF_HOUR_VN,
    };
  }

  /** Kiểm tra quy chế khóa báo/hủy cắt cơm sau 08:00 sáng (giờ VN) đối với ngày hôm nay */
  assertCutAllowed(mealDateStr: string, referenceNow: Date = new Date()) {
    const cleanDate = mealDateStr.slice(0, 10);
    const vnNow = this.getVietnamNow(referenceNow);

    if (cleanDate < vnNow.dateStr) {
      throw new BadRequestException('Không thể báo hoặc hủy cắt cơm cho ngày trong quá khứ.');
    }
    if (cleanDate === vnNow.dateStr && vnNow.isPastCutoff) {
      throw new BadRequestException(
        'Đã quá 08:00 sáng — Nhà bếp đã chốt suất ăn hôm nay, không thể báo cắt cơm hoàn 35.000đ.',
      );
    }
  }

  private getCurrentSchoolWeekDates(referenceNow: Date = new Date()): Array<{
    dayOfWeek: number;
    dateStr: string;
  }> {
    const vnNow = this.getVietnamNow(referenceNow);
    const base = new Date(`${vnNow.dateStr}T00:00:00.000Z`);
    const day = base.getUTCDay(); // 0=Sun..6=Sat
    // If Sat/Sun, show next week's Mon-Fri so parents can plan ahead
    const diffToMonday = day === 0 ? 1 : day === 6 ? 2 : 1 - day;
    const monday = new Date(base.getTime() + diffToMonday * 24 * 60 * 60 * 1000);
    const result: Array<{ dayOfWeek: number; dateStr: string }> = [];
    for (let i = 0; i < 5; i++) {
      const dt = new Date(monday.getTime() + i * 24 * 60 * 60 * 1000);
      result.push({
        dayOfWeek: i + 2, // 2..6
        dateStr: dt.toISOString().slice(0, 10),
      });
    }
    return result;
  }

  async getWeeklyForParent(user: JwtUserPayload) {
    const vnNow = this.getVietnamNow();
    const weekDates = this.getCurrentSchoolWeekDates();
    const [school, rels] = await Promise.all([
      this.prisma.school.findUnique({
        where: { id: user.schoolId },
        select: { settings: true },
      }),
      this.prisma.parentStudentRelation.findMany({
        where: { parentId: user.userId, student: { schoolId: user.schoolId } },
        include: {
          student: {
            include: {
              classes: { include: { class: { select: { id: true, name: true, gradeLevel: true } } } },
              dietaryProfile: true,
              mealCutRequests: {
                where: { status: 'CONFIRMED' },
                orderBy: { mealDate: 'asc' },
              },
            },
          },
        },
        orderBy: { student: { fullName: 'asc' } },
      }),
    ]);

    const settings = (school?.settings as Record<string, any>) ?? {};
    const menuRaw: DailyMenuItem[] =
      Array.isArray(settings.weeklyMenu) && settings.weeklyMenu.length > 0
        ? settings.weeklyMenu
        : DEFAULT_WEEKLY_MENU;

    const menuWithDates = weekDates.map((wd) => {
      const m = menuRaw.find((x) => x.dayOfWeek === wd.dayOfWeek) ?? menuRaw[0];
      const isPast = wd.dateStr < vnNow.dateStr;
      const isToday = wd.dateStr === vnNow.dateStr;
      const canModify = !isPast && !(isToday && vnNow.isPastCutoff);
      return {
        ...m,
        dateStr: wd.dateStr,
        isToday,
        isPast,
        canModify,
        lockReason: isPast
          ? 'Đã qua ngày'
          : isToday && vnNow.isPastCutoff
            ? 'Đã quá 08:00 sáng (chốt bếp)'
            : null,
      };
    });

    const currentMonthPrefix = vnNow.dateStr.slice(0, 7); // YYYY-MM

    const children = rels.map((r) => {
      const stu = r.student;
      const cls = stu.classes[0]?.class;
      const cuts = stu.mealCutRequests.map((c) => ({
        id: c.id,
        mealDate: c.mealDate.toISOString().slice(0, 10),
        reason: c.reason,
        refundAmount: c.refundAmount,
        status: c.status,
      }));
      const monthCuts = cuts.filter((c) => c.mealDate.startsWith(currentMonthPrefix));
      const monthRefundAmount = monthCuts.reduce((s, c) => s + c.refundAmount, 0);

      return {
        studentId: stu.id,
        studentCode: stu.studentCode,
        fullName: stu.fullName,
        className: cls?.name ?? 'Chưa xếp lớp',
        gradeLevel: cls?.gradeLevel ?? null,
        cuts,
        monthCutCount: monthCuts.length,
        monthRefundAmount,
        dietaryProfile: stu.dietaryProfile
          ? {
              allergens: Array.isArray(stu.dietaryProfile.allergens)
                ? (stu.dietaryProfile.allergens as string[])
                : [],
              otherAllergy: stu.dietaryProfile.otherAllergy ?? '',
              substituteNote: stu.dietaryProfile.substituteNote ?? '',
              updatedAt: stu.dietaryProfile.updatedAt.toISOString(),
            }
          : {
              allergens: [],
              otherAllergy: '',
              substituteNote: '',
              updatedAt: null,
            },
      };
    });

    return {
      mealPricePerDay: MEAL_PRICE_VND,
      cutoffTimeLabel: '08:00 sáng',
      currentVnDate: vnNow.dateStr,
      currentVnTime: `${String(vnNow.hour).padStart(2, '0')}:${String(vnNow.minute).padStart(2, '0')}`,
      isTodayLocked: vnNow.isPastCutoff,
      menu: menuWithDates,
      children,
    };
  }

  async requestMealCut(
    user: JwtUserPayload,
    dto: CreateMealCutDto,
    referenceNow: Date = new Date(),
  ) {
    const relation = await this.prisma.parentStudentRelation.findFirst({
      where: {
        parentId: user.userId,
        studentId: dto.studentId,
        student: { schoolId: user.schoolId },
      },
      include: { student: { select: { id: true, fullName: true } } },
    });
    if (!relation) {
      throw new ForbiddenException('Bạn chỉ có quyền báo cắt cơm cho con của mình.');
    }

    this.assertCutAllowed(dto.mealDate, referenceNow);

    const mealDate = new Date(`${dto.mealDate.slice(0, 10)}T00:00:00.000Z`);
    const saved = await this.prisma.mealCutRequest.upsert({
      where: {
        studentId_mealDate: { studentId: dto.studentId, mealDate },
      },
      update: {
        parentId: user.userId,
        reason: dto.reason?.trim() || 'Phụ huynh báo cắt cơm bán trú',
        refundAmount: MEAL_PRICE_VND,
        status: 'CONFIRMED',
      },
      create: {
        schoolId: user.schoolId,
        studentId: dto.studentId,
        parentId: user.userId,
        mealDate,
        reason: dto.reason?.trim() || 'Phụ huynh báo cắt cơm bán trú',
        refundAmount: MEAL_PRICE_VND,
        status: 'CONFIRMED',
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'REQUEST_MEAL_CUT',
      entityName: 'MealCutRequest',
      entityId: saved.id,
      newValue: {
        studentName: relation.student.fullName,
        mealDate: dto.mealDate.slice(0, 10),
        refundAmount: MEAL_PRICE_VND,
      },
    });

    this.realtimeGateway.emitToSchool(user.schoolId, 'meal:cut-updated', {
      studentId: dto.studentId,
      studentName: relation.student.fullName,
      mealDate: dto.mealDate.slice(0, 10),
      status: 'CONFIRMED',
    });

    return {
      id: saved.id,
      mealDate: saved.mealDate.toISOString().slice(0, 10),
      refundAmount: saved.refundAmount,
      status: saved.status,
    };
  }

  async cancelMealCut(
    user: JwtUserPayload,
    cutId: string,
    referenceNow: Date = new Date(),
  ) {
    const existing = await this.prisma.mealCutRequest.findFirst({
      where: { id: cutId, schoolId: user.schoolId, parentId: user.userId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đăng ký cắt cơm.');
    }

    const mealDateStr = existing.mealDate.toISOString().slice(0, 10);
    this.assertCutAllowed(mealDateStr, referenceNow);

    await this.prisma.mealCutRequest.delete({ where: { id: existing.id } });
    return { deletedId: existing.id, mealDate: mealDateStr };
  }

  async upsertDietaryProfile(
    user: JwtUserPayload,
    studentId: string,
    dto: UpsertDietaryProfileDto,
  ) {
    const relation = await this.prisma.parentStudentRelation.findFirst({
      where: {
        parentId: user.userId,
        studentId,
        student: { schoolId: user.schoolId },
      },
      include: { student: { select: { id: true, fullName: true } } },
    });
    if (!relation) {
      throw new ForbiddenException('Bạn chỉ có quyền cập nhật hồ sơ dị ứng cho con mình.');
    }

    const saved = await this.prisma.studentDietaryProfile.upsert({
      where: { studentId },
      update: {
        allergens: dto.allergens,
        otherAllergy: dto.otherAllergy?.trim() || null,
        substituteNote: dto.substituteNote?.trim() || null,
        updatedBy: user.userId,
      },
      create: {
        schoolId: user.schoolId,
        studentId,
        allergens: dto.allergens,
        otherAllergy: dto.otherAllergy?.trim() || null,
        substituteNote: dto.substituteNote?.trim() || null,
        updatedBy: user.userId,
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'UPDATE_DIETARY_PROFILE',
      entityName: 'StudentDietaryProfile',
      entityId: saved.id,
      newValue: {
        studentName: relation.student.fullName,
        allergens: dto.allergens,
        otherAllergy: saved.otherAllergy,
      },
    });

    return saved;
  }

  async getKitchenSummary(user: JwtUserPayload, dateStr?: string) {
    const targetDateStr =
      dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
        ? dateStr
        : this.getVietnamNow().dateStr;
    const mealDate = new Date(`${targetDateStr}T00:00:00.000Z`);

    const [cuts, allergies] = await Promise.all([
      this.prisma.mealCutRequest.findMany({
        where: { schoolId: user.schoolId, mealDate, status: 'CONFIRMED' },
        include: {
          student: {
            select: {
              id: true,
              studentCode: true,
              fullName: true,
              classes: { select: { class: { select: { name: true } } } },
            },
          },
          parent: { select: { fullName: true, phone: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.studentDietaryProfile.findMany({
        where: { schoolId: user.schoolId },
        include: {
          student: {
            select: {
              id: true,
              studentCode: true,
              fullName: true,
              classes: { select: { class: { select: { name: true } } } },
            },
          },
        },
      }),
    ]);

    return {
      date: targetDateStr,
      cutCount: cuts.length,
      cuts: cuts.map((c) => ({
        id: c.id,
        studentName: c.student.fullName,
        studentCode: c.student.studentCode,
        className: c.student.classes[0]?.class?.name ?? '—',
        parentName: c.parent.fullName,
        reason: c.reason,
        refundAmount: c.refundAmount,
      })),
      allergyStudents: allergies
        .filter(
          (a) =>
            (Array.isArray(a.allergens) && a.allergens.length > 0) ||
            Boolean(a.otherAllergy),
        )
        .map((a) => ({
          studentId: a.student.id,
          studentName: a.student.fullName,
          className: a.student.classes[0]?.class?.name ?? '—',
          allergens: Array.isArray(a.allergens) ? a.allergens : [],
          otherAllergy: a.otherAllergy,
          substituteNote: a.substituteNote,
        })),
    };
  }

  async getWeeklyMenu(schoolId: string): Promise<DailyMenuItem[]> {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { settings: true },
    });
    const settings = (school?.settings as Record<string, any>) ?? {};
    return Array.isArray(settings.weeklyMenu) && settings.weeklyMenu.length > 0
      ? settings.weeklyMenu
      : DEFAULT_WEEKLY_MENU;
  }

  async updateWeeklyMenu(user: JwtUserPayload, menu: DailyMenuItem[]) {
    if (!Array.isArray(menu) || menu.length === 0) {
      throw new BadRequestException('Danh sách thực đơn tuần không được để trống.');
    }

    const school = await this.prisma.school.findUnique({
      where: { id: user.schoolId },
      select: { settings: true },
    });
    const currentSettings = (school?.settings as Record<string, any>) ?? {};
    const sanitized = menu.map((m) => ({
      dayOfWeek: Number(m.dayOfWeek),
      dayLabel: String(m.dayLabel || `Thứ ${m.dayOfWeek}`).trim(),
      lunchMain: String(m.lunchMain || '').trim(),
      lunchSide: String(m.lunchSide || '').trim(),
      lunchSoup: String(m.lunchSoup || '').trim(),
      fruit: String(m.fruit || '').trim(),
      afternoonSnack: String(m.afternoonSnack || '').trim(),
      allergenTags: Array.isArray(m.allergenTags) ? m.allergenTags.map(String) : [],
    }));

    await this.prisma.school.update({
      where: { id: user.schoolId },
      data: {
        settings: {
          ...currentSettings,
          weeklyMenu: sanitized,
        } as any,
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'UPDATE_WEEKLY_MENU',
      entityName: 'School',
      entityId: user.schoolId,
      newValue: { daysCount: sanitized.length },
    });

    return sanitized;
  }
}
