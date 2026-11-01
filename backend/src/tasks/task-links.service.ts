import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTaskLinkDto } from './dto/create-task-link.dto';
import { TaskLinkType } from '@prisma/client';
import type { User, Task } from '@prisma/client';

const UNDIRECTED_LINK_TYPES: TaskLinkType[] = [
  TaskLinkType.RELATES_TO,
  TaskLinkType.DUPLICATES,
];

export type TaskSummary = Pick<
  Task,
  'id' | 'title' | 'taskType' | 'status' | 'priority'
>;

export interface NormalizedTaskLink {
  id: string;
  type: TaskLinkType;
  direction: 'outgoing' | 'incoming';
  createdAt: Date;
  relatedTask: TaskSummary;
}

@Injectable()
export class TaskLinksService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
  ) {}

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

  async create(
    user: User,
    projectId: string,
    sourceTaskId: string,
    dto: CreateTaskLinkDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    if (sourceTaskId === dto.targetTaskId) {
      throw new BadRequestException('Task cannot be linked to itself');
    }

    await Promise.all([
      this.getTaskInProject(projectId, sourceTaskId),
      this.getTaskInProject(projectId, dto.targetTaskId),
    ]);

    const existing = await this.prisma.taskLink.findUnique({
      where: {
        sourceTaskId_targetTaskId_type: {
          sourceTaskId,
          targetTaskId: dto.targetTaskId,
          type: dto.type,
        },
      },
    });

    if (existing) {
      throw new ConflictException('Task link already exists');
    }

    if (UNDIRECTED_LINK_TYPES.includes(dto.type)) {
      const reverseExisting = await this.prisma.taskLink.findUnique({
        where: {
          sourceTaskId_targetTaskId_type: {
            sourceTaskId: dto.targetTaskId,
            targetTaskId: sourceTaskId,
            type: dto.type,
          },
        },
      });

      if (reverseExisting) {
        throw new ConflictException('Task link already exists');
      }
    }

    return this.prisma.taskLink.create({
      data: {
        projectId,
        sourceTaskId,
        targetTaskId: dto.targetTaskId,
        type: dto.type,
        createdById: user.id,
      },
      include: {
        sourceTask: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
            priority: true,
          },
        },
        targetTask: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
            priority: true,
          },
        },
      },
    });
  }

  async findAll(
    user: User,
    projectId: string,
    taskId: string,
  ): Promise<NormalizedTaskLink[]> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    await this.getTaskInProject(projectId, taskId);

    const links = await this.prisma.taskLink.findMany({
      where: {
        projectId,
        OR: [{ sourceTaskId: taskId }, { targetTaskId: taskId }],
      },
      include: {
        sourceTask: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
            priority: true,
          },
        },
        targetTask: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
            priority: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return links.map((link) => {
      const isSource = link.sourceTaskId === taskId;

      return {
        id: link.id,
        type: link.type,
        direction: isSource ? ('outgoing' as const) : ('incoming' as const),
        createdAt: link.createdAt,
        relatedTask: isSource ? link.targetTask : link.sourceTask,
      };
    });
  }

  async remove(user: User, projectId: string, taskId: string, linkId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const link = await this.prisma.taskLink.findFirst({
      where: {
        id: linkId,
        projectId,
        OR: [{ sourceTaskId: taskId }, { targetTaskId: taskId }],
      },
    });

    if (!link) {
      throw new NotFoundException('Task link not found');
    }

    await this.prisma.taskLink.delete({
      where: {
        id: link.id,
      },
    });

    return { success: true };
  }
}
