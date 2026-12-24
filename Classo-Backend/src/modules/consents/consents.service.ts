import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateConsentFormDto, RespondConsentDto } from './dto/consent.dto';

const CATEGORY_LABELS: Record<string, string> = {
  FIELD_TRIP: 'Dã ngoại / Tham quan',
  HEALTH_CHECK: 'Khám sức khỏe / Tiêm chủng',
  EXTRACURRICULAR: 'Đăng ký ngoại khóa / CLB',
  MEDIA_PHOTO: 'Đồng ý chụp ảnh / Truyền thông',
};

@Injectable()
export class ConsentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async create(user: JwtUserPayload, dto: CreateConsentFormDto) {
    if (dto.targetScope === 'CLASS' && !dto.classId) {
      throw new BadRequestException('Vui lòng chọn lớp học áp dụng.');
    }
    if (dto.targetScope === 'GRADE' && !dto.gradeLevel) {
      throw new BadRequestException('Vui lòng chọn khối lớp áp dụng.');
    }
    if (user.role === Role.TEACHER && dto.targetScope !== 'CLASS') {
      throw new ForbiddenException('Giáo viên chỉ được tạo phiếu đồng ý cho lớp phụ trách.');
    }

    if (dto.classId) {
      const cls = await this.prisma.class.findFirst({
        where: { id: dto.classId, schoolId: user.schoolId },
        select: { id: true, homeroomTeacherId: true },
      });
      if (!cls) throw new NotFoundException('Không tìm thấy lớp học.');
    }

    const form = await this.prisma.consentForm.create({
      data: {
        schoolId: user.schoolId,
        title: dto.title.trim(),
        description: dto.description.trim(),
        category: dto.category ?? 'FIELD_TRIP',
        targetScope: dto.targetScope,
        gradeLevel: dto.targetScope === 'GRADE' ? dto.gradeLevel : null,
        classId: dto.targetScope === 'CLASS' ? dto.classId : null,
        deadline: new Date(dto.deadline),
        attachments: dto.attachments ?? [],
        status: 'OPEN',
        createdBy: user.userId,
      },
      include: {
        class: { select: { id: true, name: true } },
        creator: { select: { id: true, fullName: true } },
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'CREATE_CONSENT_FORM',
      entityName: 'ConsentForm',
      entityId: form.id,
      newValue: { title: form.title, category: form.category, targetScope: form.targetScope },
    });

    this.realtimeGateway.emitToSchool(user.schoolId, 'consent:new', {
      id: form.id,
      title: form.title,
      category: form.category,
      deadline: form.deadline.toISOString(),
    });

    return {
      ...form,
      categoryLabel: CATEGORY_LABELS[form.category] ?? form.category,
    };
  }

  /** BGH / GVCN xem danh sách phiếu đồng ý kèm thống kê phản hồi */
  async listForStaff(user: JwtUserPayload) {
    const where: any = { schoolId: user.schoolId };
    if (user.role === Role.TEACHER) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { schoolId: user.schoolId, userId: user.userId },
        include: {
          homeroomClasses: { select: { id: true } },
          assignments: { select: { classId: true } },
        },
      });
      const classIds = Array.from(
        new Set([
          ...(teacher?.homeroomClasses.map((c) => c.id) ?? []),
          ...(teacher?.assignments.map((a) => a.classId) ?? []),
        ]),
      );
      where.OR = [
        { createdBy: user.userId },
        { targetScope: 'ALL_SCHOOL' },
        ...(classIds.length > 0 ? [{ classId: { in: classIds } }] : []),
      ];
    }

    const forms = await this.prisma.consentForm.findMany({
      where,
      include: {
        class: { select: { id: true, name: true } },
        creator: { select: { id: true, fullName: true } },
        responses: { select: { id: true, decision: true, studentId: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const results = [];
    for (const f of forms) {
      const targetStudents = await this.resolveTargetStudents(user.schoolId, f);
      const approvedCount = f.responses.filter((r) => r.decision === 'APPROVED').length;
      const declinedCount = f.responses.filter((r) => r.decision === 'DECLINED').length;
      const respondedIds = new Set(f.responses.map((r) => r.studentId));
      const pendingCount = targetStudents.filter((s) => !respondedIds.has(s.id)).length;
      results.push({
        id: f.id,
        title: f.title,
        description: f.description,
        category: f.category,
        categoryLabel: CATEGORY_LABELS[f.category] ?? f.category,
        targetScope: f.targetScope,
        gradeLevel: f.gradeLevel,
        classId: f.classId,
        className: f.class?.name ?? null,
        deadline: f.deadline,
        status: f.status,
        creatorName: f.creator.fullName,
        totalStudents: targetStudents.length,
        approvedCount,
        declinedCount,
        pendingCount,
        createdAt: f.createdAt,
      });
    }

    return results;
  }

  /** Chi tiết ai đã đồng ý / từ chối / chưa phản hồi của 1 phiếu */
  async getFormResponses(user: JwtUserPayload, formId: string) {
    const form = await this.prisma.consentForm.findFirst({
      where: { id: formId, schoolId: user.schoolId },
      include: {
        class: { select: { id: true, name: true } },
        responses: {
          include: {
            student: {
              select: {
                id: true,
                studentCode: true,
                fullName: true,
                classes: { select: { class: { select: { name: true } } } },
              },
            },
            parent: { select: { id: true, fullName: true, phone: true } },
          },
          orderBy: { respondedAt: 'desc' },
        },
      },
    });
    if (!form) throw new NotFoundException('Không tìm thấy phiếu đồng ý.');

    const targetStudents = await this.resolveTargetStudents(user.schoolId, form);
    const responseMap = new Map(form.responses.map((r) => [r.studentId, r]));

    const responded = form.responses.map((r) => ({
      studentId: r.student.id,
      studentCode: r.student.studentCode,
      studentName: r.student.fullName,
      className: r.student.classes[0]?.class?.name ?? '—',
      parentName: r.parent.fullName,
      parentPhone: r.parent.phone,
      decision: r.decision,
      note: r.note,
      respondedAt: r.respondedAt.toISOString(),
    }));

    const pending = targetStudents
      .filter((s) => !responseMap.has(s.id))
      .map((s) => ({
        studentId: s.id,
        studentCode: s.studentCode,
        studentName: s.fullName,
        className: s.className,
        parents: s.parents,
      }));

    return {
      form: {
        id: form.id,
        title: form.title,
        description: form.description,
        category: form.category,
        categoryLabel: CATEGORY_LABELS[form.category] ?? form.category,
        deadline: form.deadline,
        status: form.status,
      },
      summary: {
        totalStudents: targetStudents.length,
        approvedCount: responded.filter((r) => r.decision === 'APPROVED').length,
        declinedCount: responded.filter((r) => r.decision === 'DECLINED').length,
        pendingCount: pending.length,
      },
      responded,
      pending,
    };
  }

  /** Nhắc lại phụ huynh chưa phản hồi phiếu đồng ý */
  async remindPending(user: JwtUserPayload, formId: string) {
    const detail = await this.getFormResponses(user, formId);
    const parentUserIds = new Set<string>();
    for (const st of detail.pending) {
      for (const p of st.parents) {
        parentUserIds.add(p.parentId);
      }
    }

    for (const uid of parentUserIds) {
      this.realtimeGateway.emitToUser(uid, 'notification:new', {
        id: `consent-remind-${formId}`,
        title: `[Nhắc ký phiếu] ${detail.form.title}`,
        content: `Hạn phản hồi: ${new Date(detail.form.deadline).toLocaleDateString('vi-VN')}. Vui lòng mở mục Phiếu đồng ý điện tử để xác nhận.`,
        category: 'URGENT',
        priority: 'URGENT',
        createdAt: new Date().toISOString(),
      });
    }

    return { formId, remindedParentsCount: parentUserIds.size };
  }

  async closeForm(user: JwtUserPayload, formId: string) {
    const existing = await this.prisma.consentForm.findFirst({
      where: { id: formId, schoolId: user.schoolId },
    });
    if (!existing) throw new NotFoundException('Không tìm thấy phiếu đồng ý.');

    return this.prisma.consentForm.update({
      where: { id: existing.id },
      data: { status: existing.status === 'OPEN' ? 'CLOSED' : 'OPEN' },
    });
  }

  /** Phụ huynh xem các phiếu đồng ý áp dụng cho con mình + lịch sử đã xác nhận */
  async listForParent(user: JwtUserPayload) {
    const rels = await this.prisma.parentStudentRelation.findMany({
      where: { parentId: user.userId, student: { schoolId: user.schoolId } },
      include: {
        student: {
          include: {
            classes: { include: { class: { select: { id: true, name: true, gradeLevel: true } } } },
          },
        },
      },
    });

    const result: any[] = [];
    for (const rel of rels) {
      const stu = rel.student;
      const cls = stu.classes[0]?.class;

      const forms = await this.prisma.consentForm.findMany({
        where: {
          schoolId: user.schoolId,
          OR: [
            { targetScope: 'ALL_SCHOOL' },
            ...(cls ? [{ targetScope: 'GRADE', gradeLevel: cls.gradeLevel }] : []),
            ...(cls ? [{ targetScope: 'CLASS', classId: cls.id }] : []),
          ],
        },
        include: {
          creator: { select: { fullName: true } },
          responses: {
            where: { studentId: stu.id },
            include: { parent: { select: { fullName: true } } },
          },
        },
        orderBy: [{ status: 'desc' }, { deadline: 'asc' }],
      });

      for (const f of forms) {
        const myResp = f.responses[0] ?? null;
        result.push({
          formId: f.id,
          studentId: stu.id,
          studentName: stu.fullName,
          className: cls?.name ?? 'Chưa xếp lớp',
          title: f.title,
          description: f.description,
          category: f.category,
          categoryLabel: CATEGORY_LABELS[f.category] ?? f.category,
          deadline: f.deadline,
          isExpired: f.deadline.getTime() < Date.now(),
          status: f.status,
          attachments: Array.isArray(f.attachments) ? f.attachments : [],
          creatorName: f.creator.fullName,
          response: myResp
            ? {
                id: myResp.id,
                decision: myResp.decision,
                note: myResp.note,
                respondedBy: myResp.parent.fullName,
                respondedAt: myResp.respondedAt.toISOString(),
              }
            : null,
        });
      }
    }

    return result;
  }

  /** Phụ huynh gửi xác nhận Đồng ý / Không đồng ý cho con mình */
  async respond(
    user: JwtUserPayload,
    formId: string,
    dto: RespondConsentDto,
    ipAddress?: string,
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
      throw new ForbiddenException('Bạn chỉ có quyền ký phiếu đồng ý cho con của mình.');
    }

    const form = await this.prisma.consentForm.findFirst({
      where: { id: formId, schoolId: user.schoolId },
    });
    if (!form) throw new NotFoundException('Không tìm thấy phiếu đồng ý.');
    if (form.status !== 'OPEN') {
      throw new BadRequestException('Phiếu đồng ý này đã đóng, không thể phản hồi.');
    }
    if (form.deadline.getTime() < Date.now()) {
      throw new BadRequestException('Đã quá hạn phản hồi phiếu đồng ý này.');
    }

    const saved = await this.prisma.consentResponse.upsert({
      where: {
        formId_studentId: { formId: form.id, studentId: dto.studentId },
      },
      update: {
        parentId: user.userId,
        decision: dto.decision,
        note: dto.note?.trim() || null,
        ipAddress: ipAddress ?? null,
        respondedAt: new Date(),
      },
      create: {
        schoolId: user.schoolId,
        formId: form.id,
        studentId: dto.studentId,
        parentId: user.userId,
        decision: dto.decision,
        note: dto.note?.trim() || null,
        ipAddress: ipAddress ?? null,
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'SUBMIT_CONSENT',
      entityName: 'ConsentResponse',
      entityId: saved.id,
      newValue: {
        formId: form.id,
        formTitle: form.title,
        studentId: dto.studentId,
        studentName: relation.student.fullName,
        decision: dto.decision,
        note: saved.note,
      },
      ipAddress,
    });

    return saved;
  }

  private async resolveTargetStudents(
    schoolId: string,
    form: { targetScope: string; gradeLevel: number | null; classId: string | null },
  ) {
    const where: any = { schoolId, status: 'STUDYING' };
    if (form.targetScope === 'CLASS' && form.classId) {
      where.classes = { some: { classId: form.classId } };
    } else if (form.targetScope === 'GRADE' && form.gradeLevel) {
      where.classes = { some: { class: { gradeLevel: form.gradeLevel } } };
    }

    const students = await this.prisma.student.findMany({
      where,
      select: {
        id: true,
        studentCode: true,
        fullName: true,
        classes: { select: { class: { select: { name: true } } } },
        parents: {
          select: {
            parentId: true,
            parent: { select: { fullName: true, phone: true } },
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    return students.map((s) => ({
      id: s.id,
      studentCode: s.studentCode,
      fullName: s.fullName,
      className: s.classes[0]?.class?.name ?? '—',
      parents: s.parents.map((p) => ({
        parentId: p.parentId,
        fullName: p.parent.fullName,
        phone: p.parent.phone,
      })),
    }));
  }
}
