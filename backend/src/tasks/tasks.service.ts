import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AiService } from '../ai/ai.service';
import {
  NotificationsService,
  CreateNotificationInput,
} from '../notifications/notifications.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { AddTaskToSprintDto } from '../sprints/dto/add-task-to-sprint.dto';
import {
  TaskStatus,
  Priority,
  TaskType,
  SprintStatus,
  AuditEntityType,
  AuditAction,
  NotificationType,
} from '@prisma/client';
import type { User, Tag as PrismaTag } from '@prisma/client';

const TASK_TYPE_RANK: Record<TaskType, number> = {
  [TaskType.EPIC]: 0,
  [TaskType.STORY]: 1,
  [TaskType.TASK]: 2,
  [TaskType.SUBTASK]: 3,
};

interface TaskTagRelation {
  tag: PrismaTag;
}

interface TimeEntryRelation {
  durationMinutes: number;
}

interface TaskWithTags {
  taskTags?: TaskTagRelation[];
  timeEntries?: TimeEntryRelation[];
}

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
    private readonly auditLogsService: AuditLogsService,
    private readonly notificationsService: NotificationsService,
    private readonly aiService: AiService,
  ) {}

  private mapTaskWithTags<T extends TaskWithTags>(
    task: T,
  ): Omit<T, 'taskTags' | 'timeEntries'> & {
    tags: PrismaTag[];
    timeSpentMinutes: number;
    remainingMinutes: number | null;
  } {
    const { taskTags, timeEntries, ...rest } = task;

    const tags = taskTags?.map((tt) => tt.tag) ?? [];
    const timeSpentMinutes =
      timeEntries?.reduce((sum, entry) => sum + entry.durationMinutes, 0) ?? 0;

    const estimateMinutes = (rest as { estimateMinutes?: number | null })
      .estimateMinutes;
    const remainingMinutes =
      estimateMinutes !== null && estimateMinutes !== undefined
        ? Math.max(0, estimateMinutes - timeSpentMinutes)
        : null;

    return {
      ...rest,
      tags,
      timeSpentMinutes,
      remainingMinutes,
    };
  }

  private async getNextSortOrder(
    projectId: string,
    status: TaskStatus,
  ): Promise<number> {
    const lastTask = await this.prisma.task.findFirst({
      where: { projectId, status },
      orderBy: { sortOrder: 'desc' },
    });

    return (lastTask?.sortOrder ?? 0) + 1000;
  }

  private async assertAssigneeIsMember(
    projectId: string,
    assigneeId?: string | null,
  ): Promise<void> {
    if (!assigneeId) {
      return;
    }

    const member = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: assigneeId,
        },
      },
    });

    if (!member) {
      throw new BadRequestException(
        'Assignee must be a member of this project',
      );
    }

    if (member.role === 'viewer') {
      throw new BadRequestException('Viewer cannot be assigned to a task');
    }
  }

  private async getTaskInProject(projectId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  private async assertSprintValid(projectId: string, sprintId: string) {
    const sprint = await this.prisma.sprint.findFirst({
      where: {
        id: sprintId,
        projectId,
      },
    });

    if (!sprint) {
      throw new NotFoundException('Sprint not found in this project');
    }

    if (sprint.status === SprintStatus.COMPLETED) {
      throw new BadRequestException('Cannot assign task to a completed sprint');
    }

    return sprint;
  }

  private async assertParentAllowed(
    projectId: string,
    parentId: string,
    childType: TaskType,
    childId?: string,
  ) {
    if (childId && childId === parentId) {
      throw new BadRequestException('Task cannot be its own parent');
    }

    const parent = await this.prisma.task.findFirst({
      where: {
        id: parentId,
        projectId,
      },
    });

    if (!parent) {
      throw new NotFoundException('Parent task not found in this project');
    }

    const parentRank = TASK_TYPE_RANK[parent.taskType];
    const childRank = TASK_TYPE_RANK[childType];

    if (parentRank !== childRank - 1) {
      throw new BadRequestException(
        `Invalid hierarchy: ${parent.taskType} cannot be parent of ${childType}. ` +
          `Expected parent type: ${this.getExpectedParentType(childType)}`,
      );
    }

    if (childId) {
      await this.assertNoCycle(childId, parentId);
    }
  }

  private getExpectedParentType(childType: TaskType): string {
    switch (childType) {
      case TaskType.STORY:
        return 'EPIC';
      case TaskType.TASK:
        return 'STORY';
      case TaskType.SUBTASK:
        return 'TASK';
      case TaskType.EPIC:
        return 'None (Epic cannot have parent)';
      default:
        return 'Unknown';
    }
  }

  private async assertNoCycle(taskId: string, newParentId: string) {
    let currentId: string | null = newParentId;

    while (currentId) {
      if (currentId === taskId) {
        throw new BadRequestException(
          'Parent change creates a hierarchy cycle',
        );
      }

      const current: { parentId: string | null } | null =
        await this.prisma.task.findUnique({
          where: { id: currentId },
          select: { parentId: true },
        });

      currentId = current?.parentId ?? null;
    }
  }

  private async assertChildrenCompatible(taskId: string, newType: TaskType) {
    const children = await this.prisma.task.findMany({
      where: { parentId: taskId },
      select: {
        id: true,
        title: true,
        taskType: true,
      },
    });

    const newRank = TASK_TYPE_RANK[newType];

    for (const child of children) {
      const childRank = TASK_TYPE_RANK[child.taskType];

      if (childRank !== newRank + 1) {
        throw new BadRequestException(
          `Cannot change task type to ${newType} because child "${child.title}" ` +
            `has type ${child.taskType}, which violates strict hierarchy`,
        );
      }
    }
  }

  private computeChanges<T extends object>(
    oldTask: T,
    newTask: T,
  ): Record<string, { old: unknown; new: unknown }> | null {
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    const oldRecord = oldTask as Record<string, unknown>;
    const newRecord = newTask as Record<string, unknown>;

    const fields = [
      'title',
      'description',
      'status',
      'priority',
      'taskType',
      'parentId',
      'sprintId',
      'assigneeId',
      'estimateMinutes',
      'sortOrder',
    ];

    for (const field of fields) {
      const oldValue = oldRecord[field];
      const newValue = newRecord[field];

      if (oldValue !== newValue) {
        changes[field] = { old: oldValue, new: newValue };
      }
    }

    return Object.keys(changes).length > 0 ? changes : null;
  }

  async create(user: User, projectId: string, dto: CreateTaskDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const taskType = dto.taskType ?? TaskType.TASK;
    const status = dto.status ?? TaskStatus.TODO;

    if (dto.parentId) {
      await this.assertParentAllowed(projectId, dto.parentId, taskType);
    }

    if (dto.sprintId) {
      await this.assertSprintValid(projectId, dto.sprintId);
    }

    if (dto.assigneeId) {
      await this.assertAssigneeIsMember(projectId, dto.assigneeId);
    }

    const sortOrder =
      dto.sortOrder ?? (await this.getNextSortOrder(projectId, status));

    const created = await this.prisma.task.create({
      data: {
        projectId,
        sprintId: dto.sprintId,
        parentId: dto.parentId,
        taskType,
        title: dto.title,
        description: dto.description,
        status,
        priority: dto.priority ?? Priority.MEDIUM,
        assigneeId: dto.assigneeId,
        createdById: user.id,
        sortOrder,
        estimateMinutes: dto.estimateMinutes,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        taskTags: {
          include: { tag: true },
        },
        timeEntries: {
          select: { durationMinutes: true },
        },
        parent: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
        sprint: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            children: true,
          },
        },
      },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.TASK,
      entityId: created.id,
      action: AuditAction.CREATE,
      changes: null,
    });

    if (created.assigneeId && created.assigneeId !== user.id) {
      await this.notificationsService.create({
        userId: created.assigneeId,
        projectId,
        type: NotificationType.TASK_ASSIGNED,
        title: `Task assigned: ${created.title}`,
        body: `Assigned by ${user.name}`,
        relatedEntityType: 'task',
        relatedEntityId: created.id,
      });
    }

    return this.mapTaskWithTags(created);
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const tasks = await this.prisma.task.findMany({
      where: { projectId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        taskTags: {
          include: { tag: true },
        },
        timeEntries: {
          select: { durationMinutes: true },
        },
        parent: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
        sprint: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            children: true,
          },
        },
      },
    });

    return tasks.map((task) => this.mapTaskWithTags(task));
  }

  async findOne(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        taskTags: {
          include: { tag: true },
        },
        timeEntries: {
          select: { durationMinutes: true },
        },
        parent: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
        sprint: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        children: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
            priority: true,
            sortOrder: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
        outgoingLinks: {
          include: {
            targetTask: {
              select: {
                id: true,
                title: true,
                taskType: true,
                status: true,
              },
            },
          },
        },
        incomingLinks: {
          include: {
            sourceTask: {
              select: {
                id: true,
                title: true,
                taskType: true,
                status: true,
              },
            },
          },
        },
        _count: {
          select: {
            children: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return this.mapTaskWithTags(task);
  }

  async update(
    user: User,
    projectId: string,
    taskId: string,
    dto: UpdateTaskDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const existing = await this.getTaskInProject(projectId, taskId);

    const typeChanged =
      dto.taskType !== undefined && dto.taskType !== existing.taskType;

    const parentChanged =
      dto.parentId !== undefined && dto.parentId !== existing.parentId;

    const sprintChanged =
      dto.sprintId !== undefined && dto.sprintId !== existing.sprintId;

    const nextType = dto.taskType ?? existing.taskType;
    const nextParentId =
      dto.parentId !== undefined ? dto.parentId : existing.parentId;

    if (typeChanged || parentChanged) {
      if (nextParentId) {
        await this.assertParentAllowed(
          projectId,
          nextParentId,
          nextType,
          taskId,
        );
      }

      if (typeChanged) {
        await this.assertChildrenCompatible(taskId, nextType);
      }
    }

    if (sprintChanged && dto.sprintId) {
      await this.assertSprintValid(projectId, dto.sprintId);
    }

    if (dto.assigneeId !== undefined) {
      await this.assertAssigneeIsMember(projectId, dto.assigneeId);
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        taskType: dto.taskType,
        parentId: dto.parentId,
        sprintId: dto.sprintId,
        assigneeId: dto.assigneeId,
        sortOrder: dto.sortOrder,
        estimateMinutes: dto.estimateMinutes,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        taskTags: {
          include: { tag: true },
        },
        timeEntries: {
          select: { durationMinutes: true },
        },
        parent: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
        sprint: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            children: true,
          },
        },
      },
    });

    const changes = this.computeChanges(existing, updated);

    if (changes) {
      await this.auditLogsService.log({
        projectId,
        userId: user.id,
        entityType: AuditEntityType.TASK,
        entityId: taskId,
        action: AuditAction.UPDATE,
        changes,
      });
    }

    const notificationInputs: CreateNotificationInput[] = [];

    if (
      dto.assigneeId !== undefined &&
      updated.assigneeId &&
      updated.assigneeId !== user.id &&
      existing.assigneeId !== updated.assigneeId
    ) {
      notificationInputs.push({
        userId: updated.assigneeId,
        projectId,
        type: NotificationType.TASK_ASSIGNED,
        title: `Task assigned: ${updated.title}`,
        body: `Assigned by ${user.name}`,
        relatedEntityType: 'task',
        relatedEntityId: updated.id,
      });
    }

    if (
      updated.status === TaskStatus.DONE &&
      existing.status !== TaskStatus.DONE
    ) {
      const recipients = new Set<string>();

      if (updated.createdById !== user.id) {
        recipients.add(updated.createdById);
      }

      if (updated.assigneeId && updated.assigneeId !== user.id) {
        recipients.add(updated.assigneeId);
      }

      for (const recipientId of recipients) {
        notificationInputs.push({
          userId: recipientId,
          projectId,
          type: NotificationType.TASK_COMPLETED,
          title: `Task completed: ${updated.title}`,
          body: `Completed by ${user.name}`,
          relatedEntityType: 'task',
          relatedEntityId: updated.id,
        });
      }
    }

    if (notificationInputs.length > 0) {
      await this.notificationsService.createMany(notificationInputs);
    }

    // Пересчитываем эмбеддинг задачи, чтобы suggestions в форме
    // редактирования учитывали актуальные title/description
    if (dto.title !== undefined || dto.description !== undefined) {
      await this.aiService.updateTaskEmbedding(
        taskId,
        updated.title,
        updated.description,
      );
    }

    return this.mapTaskWithTags(updated);
  }

  async move(user: User, projectId: string, taskId: string, dto: MoveTaskDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const existing = await this.getTaskInProject(projectId, taskId);

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        status: dto.status,
        sortOrder: dto.sortOrder,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        taskTags: {
          include: { tag: true },
        },
        timeEntries: {
          select: { durationMinutes: true },
        },
        parent: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
        sprint: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            children: true,
          },
        },
      },
    });

    const changes = this.computeChanges(existing, updated);

    if (changes) {
      await this.auditLogsService.log({
        projectId,
        userId: user.id,
        entityType: AuditEntityType.TASK,
        entityId: taskId,
        action: AuditAction.UPDATE,
        changes,
      });
    }

    if (
      updated.status === TaskStatus.DONE &&
      existing.status !== TaskStatus.DONE
    ) {
      const recipients = new Set<string>();

      if (updated.createdById !== user.id) {
        recipients.add(updated.createdById);
      }

      if (updated.assigneeId && updated.assigneeId !== user.id) {
        recipients.add(updated.assigneeId);
      }

      if (recipients.size > 0) {
        const notificationInputs: CreateNotificationInput[] = [];

        for (const recipientId of recipients) {
          notificationInputs.push({
            userId: recipientId,
            projectId,
            type: NotificationType.TASK_COMPLETED,
            title: `Task completed: ${updated.title}`,
            body: `Completed by ${user.name}`,
            relatedEntityType: 'task',
            relatedEntityId: updated.id,
          });
        }

        await this.notificationsService.createMany(notificationInputs);
      }
    }

    return this.mapTaskWithTags(updated);
  }

  async remove(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const existing = await this.getTaskInProject(projectId, taskId);

    try {
      await this.prisma.task.delete({
        where: { id: taskId },
      });
    } catch (error: unknown) {
      const prismaError = error as { code?: string };
      if (prismaError.code === 'P2003') {
        throw new BadRequestException(
          'Cannot delete task because it has child tasks. Move or delete children first.',
        );
      }

      throw error;
    }

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.TASK,
      entityId: taskId,
      action: AuditAction.DELETE,
      changes: {
        title: { old: existing.title, new: null },
        status: { old: existing.status, new: null },
      },
    });

    return { success: true };
  }

  async addToSprint(
    user: User,
    projectId: string,
    taskId: string,
    dto: AddTaskToSprintDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTaskInProject(projectId, taskId);

    const sprint = await this.prisma.sprint.findFirst({
      where: {
        id: dto.sprintId,
        projectId,
      },
    });

    if (!sprint) {
      throw new NotFoundException('Sprint not found');
    }

    if (sprint.status === SprintStatus.COMPLETED) {
      throw new BadRequestException('Cannot add task to a completed sprint');
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        sprintId: dto.sprintId,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        taskTags: {
          include: { tag: true },
        },
        timeEntries: {
          select: { durationMinutes: true },
        },
        parent: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
        sprint: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            children: true,
          },
        },
      },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.TASK,
      entityId: taskId,
      action: AuditAction.UPDATE,
      changes: {
        sprintId: { old: null, new: dto.sprintId },
      },
    });

    return this.mapTaskWithTags(updated);
  }

  async removeFromSprint(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const task = await this.getTaskInProject(projectId, taskId);

    if (!task.sprintId) {
      throw new BadRequestException('Task is not in any sprint');
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        sprintId: null,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        taskTags: {
          include: { tag: true },
        },
        timeEntries: {
          select: { durationMinutes: true },
        },
        parent: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
        sprint: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            children: true,
          },
        },
      },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.TASK,
      entityId: taskId,
      action: AuditAction.UPDATE,
      changes: {
        sprintId: { old: task.sprintId, new: null },
      },
    });

    return this.mapTaskWithTags(updated);
  }
}
