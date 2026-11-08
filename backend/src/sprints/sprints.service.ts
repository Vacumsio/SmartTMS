import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  NotificationsService,
  CreateNotificationInput,
} from '../notifications/notifications.service';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';
import {
  SprintStatus,
  AuditEntityType,
  AuditAction,
  NotificationType,
} from '@prisma/client';
import type { User } from '@prisma/client';

@Injectable()
export class SprintsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
    private readonly auditLogsService: AuditLogsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async getSprintInProject(projectId: string, sprintId: string) {
    const sprint = await this.prisma.sprint.findFirst({
      where: {
        id: sprintId,
        projectId,
      },
    });

    if (!sprint) {
      throw new NotFoundException('Sprint not found');
    }

    return sprint;
  }

  async create(user: User, projectId: string, dto: CreateSprintDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const created = await this.prisma.sprint.create({
      data: {
        projectId,
        name: dto.name,
        goal: dto.goal,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        status: SprintStatus.PLANNED,
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.SPRINT,
      entityId: created.id,
      action: AuditAction.CREATE,
      changes: null,
    });

    return created;
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.sprint.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });
  }

  async findOne(user: User, projectId: string, sprintId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const sprint = await this.prisma.sprint.findFirst({
      where: {
        id: sprintId,
        projectId,
      },
      include: {
        tasks: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
            priority: true,
            sortOrder: true,
            assigneeId: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!sprint) {
      throw new NotFoundException('Sprint not found');
    }

    return sprint;
  }

  async update(
    user: User,
    projectId: string,
    sprintId: string,
    dto: UpdateSprintDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const sprint = await this.getSprintInProject(projectId, sprintId);

    if (sprint.status !== SprintStatus.PLANNED) {
      throw new BadRequestException('Only PLANNED sprints can be updated.');
    }

    return this.prisma.sprint.update({
      where: { id: sprintId },
      data: {
        name: dto.name,
        goal: dto.goal,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });
  }

  async remove(user: User, projectId: string, sprintId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const sprint = await this.getSprintInProject(projectId, sprintId);

    if (sprint.status !== SprintStatus.PLANNED) {
      throw new BadRequestException('Only PLANNED sprints can be deleted.');
    }

    await this.prisma.sprint.delete({ where: { id: sprintId } });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.SPRINT,
      entityId: sprintId,
      action: AuditAction.DELETE,
      changes: {
        name: { old: sprint.name, new: null },
      },
    });

    return { success: true };
  }

  async start(user: User, projectId: string, sprintId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const sprint = await this.getSprintInProject(projectId, sprintId);

    if (sprint.status !== SprintStatus.PLANNED) {
      throw new BadRequestException('Only PLANNED sprints can be started.');
    }

    const activeSprint = await this.prisma.sprint.findFirst({
      where: {
        projectId,
        status: SprintStatus.ACTIVE,
      },
    });

    if (activeSprint) {
      throw new BadRequestException(
        `Cannot start sprint because another sprint is already active: "${activeSprint.name}".`,
      );
    }

    const updated = await this.prisma.sprint.update({
      where: { id: sprintId },
      data: {
        status: SprintStatus.ACTIVE,
        startDate: new Date(),
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.SPRINT,
      entityId: sprintId,
      action: AuditAction.UPDATE,
      changes: {
        status: { old: SprintStatus.PLANNED, new: SprintStatus.ACTIVE },
      },
    });

    return updated;
  }

  async complete(
    user: User,
    projectId: string,
    sprintId: string,
    moveToBacklog: boolean = false,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const sprint = await this.getSprintInProject(projectId, sprintId);

    if (sprint.status !== SprintStatus.ACTIVE) {
      throw new BadRequestException('Only ACTIVE sprints can be completed.');
    }

    await this.prisma.$transaction(async (tx) => {
      if (moveToBacklog) {
        await tx.task.updateMany({
          where: {
            sprintId: sprintId,
            status: { not: 'DONE' },
          },
          data: {
            sprintId: null,
          },
        });
      }

      await tx.sprint.update({
        where: { id: sprintId },
        data: {
          status: SprintStatus.COMPLETED,
          endDate: new Date(),
        },
      });
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.SPRINT,
      entityId: sprintId,
      action: AuditAction.UPDATE,
      changes: {
        status: { old: SprintStatus.ACTIVE, new: SprintStatus.COMPLETED },
      },
    });

    const members = await this.prisma.projectMember.findMany({
      where: { projectId },
      select: {
        userId: true,
      },
    });

    const recipients = members
      .map((member) => member.userId)
      .filter((memberUserId) => memberUserId !== user.id);

    if (recipients.length > 0) {
      const notificationInputs: CreateNotificationInput[] = recipients.map(
        (recipientId) => ({
          userId: recipientId,
          projectId,
          type: NotificationType.SPRINT_COMPLETED,
          title: `Sprint completed: ${sprint.name}`,
          body: sprint.goal
            ? sprint.goal.length > 200
              ? `${sprint.goal.slice(0, 200)}...`
              : sprint.goal
            : undefined,
          relatedEntityType: 'sprint',
          relatedEntityId: sprintId,
        }),
      );

      await this.notificationsService.createMany(notificationInputs);
    }

    return this.findOne(user, projectId, sprintId);
  }
}
