import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  BankWebhookPayloadDto,
  BulkCreateTuitionDto,
  UpdateBankConfigDto,
  VerifyManualPaymentDto,
} from './dto/tuition.dto';

const DEFAULT_BANK_BIN = process.env.SCHOOL_BANK_BIN || '970436'; // Vietcombank
const DEFAULT_BANK_ACCOUNT = process.env.SCHOOL_BANK_ACCOUNT || '0011001932418';
const DEFAULT_BANK_ACCOUNT_NAME =
  process.env.SCHOOL_BANK_ACCOUNT_NAME || 'TRUONG THPT CHU VAN AN';

@Injectable()
export class TuitionService {
  private readonly logger = new Logger(TuitionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  private buildVietQrInfo(invoiceCode: string, remainingAmount: number, schoolSettings: any) {
    const bankBin = schoolSettings?.bank?.bin || DEFAULT_BANK_BIN;
    const bankName = schoolSettings?.bank?.bankName || 'Vietcombank';
    const accountNo = schoolSettings?.bank?.accountNo || DEFAULT_BANK_ACCOUNT;
    const accountName = schoolSettings?.bank?.accountName || DEFAULT_BANK_ACCOUNT_NAME;
    const transferContent = invoiceCode;
    const qrImageUrl = `https://img.vietqr.io/image/${encodeURIComponent(bankBin)}-${encodeURIComponent(
      accountNo,
    )}-compact2.png?amount=${remainingAmount}&addInfo=${encodeURIComponent(
      transferContent,
    )}&accountName=${encodeURIComponent(accountName)}`;

    return {
      bankBin,
      bankName,
      accountNo,
      accountName,
      transferContent,
      amount: remainingAmount,
      qrImageUrl,
    };
  }

  private generateInvoiceCode(studentCode: string): string {
    const now = new Date();
    const ym = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    const cleanStu = studentCode.replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase();
    return `CLS${ym}${cleanStu}${rand}`;
  }

  /** BGH / Kế toán tạo hóa đơn học phí hàng loạt theo lớp hoặc 1 học sinh */
  async createBulkInvoices(user: JwtUserPayload, dto: BulkCreateTuitionDto) {
    if (!dto.classId && !dto.studentId) {
      throw new BadRequestException('Vui lòng chọn lớp học hoặc học sinh cụ thể.');
    }

    const totalAmount = dto.items.reduce((sum, it) => sum + Number(it.amount), 0);
    if (totalAmount <= 0) {
      throw new BadRequestException('Tổng số tiền phải lớn hơn 0.');
    }

    const students = dto.studentId
      ? await this.prisma.student.findMany({
          where: { id: dto.studentId, schoolId: user.schoolId },
          select: { id: true, studentCode: true, fullName: true },
        })
      : await this.prisma.student.findMany({
          where: {
            schoolId: user.schoolId,
            status: 'STUDYING',
            classes: { some: { classId: dto.classId } },
          },
          select: { id: true, studentCode: true, fullName: true },
        });

    if (students.length === 0) {
      throw new NotFoundException('Không tìm thấy học sinh phù hợp để tạo hóa đơn.');
    }

    const dueDate = new Date(`${dto.dueDate.slice(0, 10)}T00:00:00.000Z`);
    const created: any[] = [];

    for (const stu of students) {
      const inv = await this.prisma.tuitionInvoice.create({
        data: {
          schoolId: user.schoolId,
          studentId: stu.id,
          semesterId: dto.semesterId ?? null,
          invoiceCode: this.generateInvoiceCode(stu.studentCode),
          title: dto.title.trim(),
          items: dto.items as any,
          totalAmount,
          paidAmount: 0,
          dueDate,
          status: 'UNPAID',
          createdBy: user.userId,
        },
      });
      created.push(inv);
    }

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'CREATE_TUITION_INVOICES',
      entityName: 'TuitionInvoice',
      newValue: { title: dto.title, count: created.length, totalAmount },
    });

    return { createdCount: created.length, invoices: created };
  }

  /** BGH / Kế toán xem danh sách hóa đơn & công nợ toàn trường */
  async listForAdmin(user: JwtUserPayload, statusFilter?: string) {
    const where: any = { schoolId: user.schoolId };
    if (statusFilter && statusFilter !== 'ALL') {
      where.status = statusFilter;
    }

    const invoices = await this.prisma.tuitionInvoice.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            classes: { select: { class: { select: { name: true } } } },
          },
        },
        payments: {
          include: { verifier: { select: { fullName: true } } },
          orderBy: { paidAt: 'desc' },
        },
      },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
      take: 200,
    });

    const totalExpected = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);

    return {
      summary: {
        totalInvoices: invoices.length,
        paidCount: invoices.filter((i) => i.status === 'PAID').length,
        unpaidCount: invoices.filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED').length,
        totalExpected,
        totalCollected,
        totalRemaining: Math.max(0, totalExpected - totalCollected),
      },
      invoices: invoices.map((inv) => ({
        id: inv.id,
        invoiceCode: inv.invoiceCode,
        title: inv.title,
        studentId: inv.student.id,
        studentCode: inv.student.studentCode,
        studentName: inv.student.fullName,
        className: inv.student.classes[0]?.class?.name ?? '—',
        items: Array.isArray(inv.items) ? inv.items : [],
        totalAmount: inv.totalAmount,
        paidAmount: inv.paidAmount,
        remainingAmount: Math.max(0, inv.totalAmount - inv.paidAmount),
        dueDate: inv.dueDate.toISOString().slice(0, 10),
        status: inv.status,
        paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
        payments: inv.payments.map((p) => ({
          id: p.id,
          amount: p.amount,
          method: p.method,
          provider: p.provider,
          externalTxId: p.externalTxId,
          verifierName: p.verifier?.fullName ?? null,
          note: p.note,
          paidAt: p.paidAt.toISOString(),
        })),
      })),
    };
  }

  /**
   * Phụ huynh xem danh sách khoản thu của con kèm VietQR động.
   * TUYỆT ĐỐI KHÔNG cho phép phụ huynh tự bấm xác nhận thanh toán.
   */
  async listForParent(user: JwtUserPayload) {
    const [school, rels] = await Promise.all([
      this.prisma.school.findUnique({
        where: { id: user.schoolId },
        select: { settings: true },
      }),
      this.prisma.parentStudentRelation.findMany({
        where: { parentId: user.userId, student: { schoolId: user.schoolId } },
        select: { studentId: true },
      }),
    ]);

    const studentIds = rels.map((r) => r.studentId);
    if (studentIds.length === 0) return [];

    const invoices = await this.prisma.tuitionInvoice.findMany({
      where: { schoolId: user.schoolId, studentId: { in: studentIds } },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            classes: { select: { class: { select: { name: true } } } },
          },
        },
        payments: {
          orderBy: { paidAt: 'desc' },
        },
      },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    });

    return invoices.map((inv) => {
      const remaining = Math.max(0, inv.totalAmount - inv.paidAmount);
      return {
        id: inv.id,
        invoiceCode: inv.invoiceCode,
        title: inv.title,
        studentId: inv.student.id,
        studentCode: inv.student.studentCode,
        studentName: inv.student.fullName,
        className: inv.student.classes[0]?.class?.name ?? '—',
        items: Array.isArray(inv.items) ? inv.items : [],
        totalAmount: inv.totalAmount,
        paidAmount: inv.paidAmount,
        remainingAmount: remaining,
        dueDate: inv.dueDate.toISOString().slice(0, 10),
        status: inv.status,
        paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
        vietQr:
          remaining > 0 && inv.status !== 'CANCELLED'
            ? this.buildVietQrInfo(inv.invoiceCode, remaining, school?.settings)
            : null,
        payments: inv.payments.map((p) => ({
          id: p.id,
          amount: p.amount,
          method: p.method,
          provider: p.provider,
          externalTxId: p.externalTxId,
          note: p.note,
          paidAt: p.paidAt.toISOString(),
        })),
      };
    });
  }

  /**
   * Kế toán / BGH đối soát và xác nhận thanh toán thủ công (chỉ SCHOOL_ADMIN / SUPER_ADMIN).
   */
  async verifyManualPayment(
    user: JwtUserPayload,
    invoiceId: string,
    dto: VerifyManualPaymentDto,
    ipAddress?: string,
  ) {
    const invoice = await this.prisma.tuitionInvoice.findFirst({
      where: { id: invoiceId, schoolId: user.schoolId },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            parents: { select: { parentId: true } },
          },
        },
      },
    });
    if (!invoice) throw new NotFoundException('Không tìm thấy hóa đơn học phí.');
    if (invoice.status === 'PAID') {
      throw new BadRequestException('Hóa đơn này đã được thanh toán đủ.');
    }

    const externalTxId =
      dto.externalTxId?.trim() || `MANUAL-${invoice.invoiceCode}-${Date.now()}`;

    const duplicate = await this.prisma.tuitionPayment.findUnique({
      where: { externalTxId },
    });
    if (duplicate) {
      throw new BadRequestException('Mã giao dịch đối soát này đã được ghi nhận trước đó.');
    }

    return this.applyVerifiedPayment({
      invoice,
      amount: dto.amount,
      method: dto.method,
      provider: 'ACCOUNTANT',
      externalTxId,
      verifiedBy: user.userId,
      note: dto.note?.trim() || 'Kế toán nhà trường xác nhận đối soát',
      rawPayload: null,
      ipAddress,
    });
  }

  /**
   * Webhook nhận giao dịch ngân hàng tự động từ SePay / payOS / Casso.
   * Xác thực secret header, chống xử lý trùng bằng externalTxId (Idempotent).
   */
  async handleBankWebhook(
    providerRaw: string,
    authHeader: string | undefined,
    payload: BankWebhookPayloadDto,
  ) {
    const provider = (providerRaw || 'SEPAY').toUpperCase();
    const expectedSecret = process.env.TUITION_WEBHOOK_SECRET || 'classo_sepay_dev_secret_2026';

    const provided = (authHeader || '')
      .replace(/^Apikey\s+/i, '')
      .replace(/^Bearer\s+/i, '')
      .trim();

    if (!provided || provided !== expectedSecret) {
      throw new UnauthorizedException('Webhook secret không hợp lệ.');
    }

    if (payload.transferType && payload.transferType.toLowerCase() !== 'in') {
      return { ignored: true, reason: 'Không phải giao dịch tiền vào' };
    }

    const amount = Number(payload.transferAmount ?? payload.amount ?? 0);
    if (!amount || amount <= 0) {
      throw new BadRequestException('Số tiền giao dịch không hợp lệ.');
    }

    const text = `${payload.content || ''} ${payload.description || ''}`.toUpperCase();
    const codeMatch = text.match(/CLS[A-Z0-9]{6,20}/);
    if (!codeMatch) {
      this.logger.warn(`Webhook ${provider} không tìm thấy mã hóa đơn CLS... trong nội dung: ${text}`);
      return { matched: false, reason: 'Không tìm thấy mã hóa đơn hợp lệ trong nội dung chuyển khoản' };
    }

    const invoiceCode = codeMatch[0];
    const externalTxId = String(
      payload.referenceCode || payload.id || `${provider}-${invoiceCode}-${amount}`,
    );

    // Chống xử lý trùng (Idempotency)
    const existingTx = await this.prisma.tuitionPayment.findUnique({
      where: { externalTxId },
    });
    if (existingTx) {
      return { matched: true, duplicate: true, paymentId: existingTx.id };
    }

    const invoice = await this.prisma.tuitionInvoice.findUnique({
      where: { invoiceCode },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            parents: { select: { parentId: true } },
          },
        },
      },
    });
    if (!invoice) {
      return { matched: false, invoiceCode, reason: 'Không tìm thấy hóa đơn khớp mã' };
    }

    const result = await this.applyVerifiedPayment({
      invoice,
      amount,
      method: 'VIETQR_WEBHOOK',
      provider,
      externalTxId,
      verifiedBy: null,
      note: `Tự động đối soát qua ${provider}: ${text.trim().slice(0, 180)}`,
      rawPayload: payload as any,
    });

    return { matched: true, duplicate: false, ...result };
  }

  private async applyVerifiedPayment(params: {
    invoice: {
      id: string;
      schoolId: string;
      invoiceCode: string;
      title: string;
      totalAmount: number;
      paidAmount: number;
      createdBy: string;
      student: { id: string; fullName: string; parents: Array<{ parentId: string }> };
    };
    amount: number;
    method: string;
    provider: string;
    externalTxId: string;
    verifiedBy: string | null;
    note: string;
    rawPayload: any;
    ipAddress?: string;
  }) {
    const newPaidAmount = params.invoice.paidAmount + params.amount;
    const isFullyPaid = newPaidAmount >= params.invoice.totalAmount;
    const newStatus = isFullyPaid ? 'PAID' : 'PARTIAL';
    const now = new Date();

    const [payment, updatedInvoice] = await this.prisma.$transaction([
      this.prisma.tuitionPayment.create({
        data: {
          schoolId: params.invoice.schoolId,
          invoiceId: params.invoice.id,
          amount: params.amount,
          method: params.method,
          provider: params.provider,
          externalTxId: params.externalTxId,
          verifiedBy: params.verifiedBy,
          note: params.note,
          rawPayload: params.rawPayload,
          paidAt: now,
        },
      }),
      this.prisma.tuitionInvoice.update({
        where: { id: params.invoice.id },
        data: {
          paidAmount: newPaidAmount,
          status: newStatus,
          paidAt: isFullyPaid ? now : undefined,
        },
      }),
    ]);

    await this.auditService.log({
      schoolId: params.invoice.schoolId,
      userId: params.verifiedBy || params.invoice.createdBy,
      action:
        params.method === 'VIETQR_WEBHOOK'
          ? 'WEBHOOK_TUITION_PAYMENT'
          : 'VERIFY_TUITION_PAYMENT',
      entityName: 'TuitionInvoice',
      entityId: params.invoice.id,
      oldValue: { paidAmount: params.invoice.paidAmount },
      newValue: {
        invoiceCode: params.invoice.invoiceCode,
        amount: params.amount,
        paidAmount: newPaidAmount,
        status: newStatus,
        provider: params.provider,
        externalTxId: params.externalTxId,
      },
      ipAddress: params.ipAddress,
    });

    for (const p of params.invoice.student.parents) {
      this.realtimeGateway.emitToUser(p.parentId, 'tuition:paid', {
        invoiceId: params.invoice.id,
        invoiceCode: params.invoice.invoiceCode,
        title: params.invoice.title,
        studentName: params.invoice.student.fullName,
        amount: params.amount,
        status: newStatus,
        provider: params.provider,
        paidAt: now.toISOString(),
      });
    }

    return { payment, invoice: updatedInvoice };
  }

  async getBankConfig(schoolId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { settings: true },
    });
    const settings = (school?.settings as Record<string, any>) ?? {};
    return {
      bin: settings.bank?.bin || DEFAULT_BANK_BIN,
      bankName: settings.bank?.bankName || 'Vietcombank',
      accountNo: settings.bank?.accountNo || DEFAULT_BANK_ACCOUNT,
      accountName: settings.bank?.accountName || 'TRUONG TIEU HOC KIM DONG',
    };
  }

  async updateBankConfig(user: JwtUserPayload, dto: UpdateBankConfigDto) {
    const school = await this.prisma.school.findUnique({
      where: { id: user.schoolId },
      select: { settings: true },
    });
    const currentSettings = (school?.settings as Record<string, any>) ?? {};
    const bank = {
      bin: dto.bin.trim(),
      bankName: dto.bankName.trim(),
      accountNo: dto.accountNo.trim(),
      accountName: dto.accountName.trim().toUpperCase(),
    };

    await this.prisma.school.update({
      where: { id: user.schoolId },
      data: {
        settings: {
          ...currentSettings,
          bank,
        } as any,
      },
    });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: user.userId,
      action: 'UPDATE_TUITION_BANK_CONFIG',
      entityName: 'School',
      entityId: user.schoolId,
      newValue: bank,
    });

    return bank;
  }
}
