import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { AuditEntityType, AuditAction } from '@prisma/client';
import type { User, AuditLog } from '@prisma/client';
import { Prisma } from '@prisma/client';

export interface AuditLogInput {
  projectId: string;
  userId: string;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  changes?: Record<string, { old: unknown; new: unknown }> | null;
}

export interface AuditLogFilters {
  entityType?: AuditEntityType;
  action?: AuditAction;
  userId?: string;
  entityId?: string;
  limit?: number;
  offset?: number;
}

@Injectable()
export class AuditLogsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => ProjectsService))
    private readonly projectsService: ProjectsService,
  ) {}

  async log(input: AuditLogInput): Promise<AuditLog> {
    return this.prisma.auditLog.create({
      data: {
        projectId: input.projectId,
        userId: input.userId,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        changes: input.changes
          ? (input.changes as Prisma.InputJsonValue)
          : undefined,
      },
    });
  }

  async findAll(user: User, projectId: string, filters: AuditLogFilters) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const limit = Math.min(filters.limit ?? 50, 200);
    const offset = filters.offset ?? 0;

    const where = {
      projectId,
      ...(filters.entityType && { entityType: filters.entityType }),
      ...(filters.action && { action: filters.action }),
      ...(filters.userId && { userId: filters.userId }),
      ...(filters.entityId && { entityId: filters.entityId }),
    };

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items,
      total,
      limit,
      offset,
    };
  }

  async findForEntity(
    user: User,
    projectId: string,
    entityType: AuditEntityType,
    entityId: string,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.auditLog.findMany({
      where: {
        projectId,
        entityType,
        entityId,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }
}
