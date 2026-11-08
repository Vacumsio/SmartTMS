import {
  BadRequestException,
  Inject,
  Injectable,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { Prisma, AuditEntityType, AuditAction } from '@prisma/client';
import type { User, AuditLog } from '@prisma/client';

export type AuditEntityTypeDto =
  | 'task'
  | 'sprint'
  | 'project'
  | 'test_case'
  | 'test_suite'
  | 'test_run'
  | 'tag'
  | 'comment'
  | 'attachment'
  | 'time_entry'
  | 'requirement_link'
  | 'task_link'
  | 'project_member';

export type AuditActionDto = 'create' | 'update' | 'delete';

export interface AuditLogDto {
  id: string;
  projectId: string;
  userId: string;
  entityType: AuditEntityTypeDto;
  entityId: string;
  action: AuditActionDto;
  changes: Record<string, { old: unknown; new: unknown }> | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface AuditLogInput {
  projectId: string;
  userId: string;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  changes?: Record<string, { old: unknown; new: unknown }> | null;
}

export interface AuditLogFilters {
  entityType?: string;
  action?: string;
  userId?: string;
  entityId?: string;
  limit?: number;
  offset?: number;
}

export interface AuditLogListResponse {
  items: AuditLogDto[];
  total: number;
  limit: number;
  offset: number;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ENTITY_TYPE_BY_QUERY: Record<string, AuditEntityType> = {
  task: AuditEntityType.TASK,
  sprint: AuditEntityType.SPRINT,
  project: AuditEntityType.PROJECT,
  test_case: AuditEntityType.TEST_CASE,
  test_suite: AuditEntityType.TEST_SUITE,
  test_run: AuditEntityType.TEST_RUN,
  tag: AuditEntityType.TAG,
  comment: AuditEntityType.COMMENT,
  attachment: AuditEntityType.ATTACHMENT,
  time_entry: AuditEntityType.TIME_ENTRY,
  requirement_link: AuditEntityType.REQUIREMENT_LINK,
  task_link: AuditEntityType.TASK_LINK,
  project_member: AuditEntityType.PROJECT_MEMBER,
};

const ACTION_BY_QUERY: Record<string, AuditAction> = {
  create: AuditAction.CREATE,
  update: AuditAction.UPDATE,
  delete: AuditAction.DELETE,
};

type AuditLogWithUser = AuditLog & {
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
};

@Injectable()
export class AuditLogsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => ProjectsService))
    private readonly projectsService: ProjectsService,
  ) {}

  private parseEntityType(value?: string): AuditEntityType | undefined {
    if (!value) {
      return undefined;
    }

    const normalized = value.trim().toLowerCase();
    const parsed = ENTITY_TYPE_BY_QUERY[normalized];

    if (!parsed) {
      throw new BadRequestException(`Invalid entityType filter: ${value}`);
    }

    return parsed;
  }

  private parseAction(value?: string): AuditAction | undefined {
    if (!value) {
      return undefined;
    }

    const normalized = value.trim().toLowerCase();
    const parsed = ACTION_BY_QUERY[normalized];

    if (!parsed) {
      throw new BadRequestException(`Invalid action filter: ${value}`);
    }

    return parsed;
  }

  private assertUuid(value: string | undefined, field: string): void {
    if (value === undefined || value === '') {
      return;
    }

    if (!UUID_REGEX.test(value)) {
      throw new BadRequestException(`${field} must be a valid UUID`);
    }
  }

  private mapEntityTypeToDto(entityType: AuditEntityType): AuditEntityTypeDto {
    switch (entityType) {
      case AuditEntityType.TASK:
        return 'task';
      case AuditEntityType.SPRINT:
        return 'sprint';
      case AuditEntityType.PROJECT:
        return 'project';
      case AuditEntityType.TEST_CASE:
        return 'test_case';
      case AuditEntityType.TEST_SUITE:
        return 'test_suite';
      case AuditEntityType.TEST_RUN:
        return 'test_run';
      case AuditEntityType.TAG:
        return 'tag';
      case AuditEntityType.COMMENT:
        return 'comment';
      case AuditEntityType.ATTACHMENT:
        return 'attachment';
      case AuditEntityType.TIME_ENTRY:
        return 'time_entry';
      case AuditEntityType.REQUIREMENT_LINK:
        return 'requirement_link';
      case AuditEntityType.TASK_LINK:
        return 'task_link';
      case AuditEntityType.PROJECT_MEMBER:
        return 'project_member';
      default: {
        const exhaustiveCheck: never = entityType;
        throw new Error(`Unhandled entity type: ${String(exhaustiveCheck)}`);
      }
    }
  }

  private mapActionToDto(action: AuditAction): AuditActionDto {
    switch (action) {
      case AuditAction.CREATE:
        return 'create';
      case AuditAction.UPDATE:
        return 'update';
      case AuditAction.DELETE:
        return 'delete';
      default: {
        const exhaustiveCheck: never = action;
        throw new Error(`Unhandled action: ${String(exhaustiveCheck)}`);
      }
    }
  }

  private mapAuditLogToDto(item: AuditLogWithUser): AuditLogDto {
    return {
      id: item.id,
      projectId: item.projectId,
      userId: item.userId,
      entityType: this.mapEntityTypeToDto(item.entityType),
      entityId: item.entityId,
      action: this.mapActionToDto(item.action),
      changes: item.changes as unknown as Record<
        string,
        { old: unknown; new: unknown }
      > | null,
      createdAt: item.createdAt.toISOString(),
      user: item.user
        ? {
            id: item.user.id,
            name: item.user.name,
            email: item.user.email,
          }
        : null,
    };
  }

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

  async findAll(
    user: User,
    projectId: string,
    filters: AuditLogFilters,
  ): Promise<AuditLogListResponse> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const entityType = this.parseEntityType(filters.entityType);
    const action = this.parseAction(filters.action);

    this.assertUuid(filters.userId, 'userId');
    this.assertUuid(filters.entityId, 'entityId');

    const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
    const offset = Math.max(filters.offset ?? 0, 0);

    const where: Prisma.AuditLogWhereInput = {
      projectId,
    };

    if (entityType) {
      where.entityType = entityType;
    }

    if (action) {
      where.action = action;
    }

    if (filters.userId) {
      where.userId = filters.userId;
    }

    if (filters.entityId) {
      where.entityId = filters.entityId;
    }

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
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
      items: items.map((item) => this.mapAuditLogToDto(item)),
      total,
      limit,
      offset,
    };
  }

  async findForEntity(
    user: User,
    projectId: string,
    entityType: string,
    entityId: string,
  ): Promise<AuditLogDto[]> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const parsedEntityType = this.parseEntityType(entityType);
    this.assertUuid(entityId, 'entityId');

    const items = await this.prisma.auditLog.findMany({
      where: {
        projectId,
        entityType: parsedEntityType,
        entityId,
      },
      orderBy: {
        createdAt: 'desc',
      },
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

    return items.map((item) => this.mapAuditLogToDto(item));
  }
}
