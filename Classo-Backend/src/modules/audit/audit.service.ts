import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditLogInput {
  schoolId: string;
  userId: string;
  action: string;
  entityName: string;
  entityId?: string | null;
  oldValue?: Prisma.InputJsonValue | null;
  newValue?: Prisma.InputJsonValue | null;
  ipAddress?: string | null;
}

export interface AuditLogQuery {
  action?: string;
  entityName?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /** Ghi nhật ký kiểm toán phục vụ truy vết bảo mật (Nghị định 13/2023/NĐ-CP) */
  async log(input: AuditLogInput) {
    return this.prisma.auditLog.create({
      data: {
        schoolId: input.schoolId,
        userId: input.userId,
        action: input.action,
        entityName: input.entityName,
        entityId: input.entityId ?? null,
        oldValue: input.oldValue ?? Prisma.JsonNull,
        newValue: input.newValue ?? Prisma.JsonNull,
        ipAddress: input.ipAddress ?? null,
      },
    });
  }

  /** Tra cứu nhật ký kiểm toán của trường (phân trang, lọc theo hành động) */
  async findAll(schoolId: string, query: AuditLogQuery = {}) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 25)));
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {
      schoolId,
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityName ? { entityName: query.entityName } : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { id: true, fullName: true, phone: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      items: items.map((item) => ({
        id: item.id,
        action: item.action,
        entityName: item.entityName,
        entityId: item.entityId,
        oldValue: item.oldValue,
        newValue: item.newValue,
        ipAddress: item.ipAddress,
        createdAt: item.createdAt,
        actor: item.user,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
