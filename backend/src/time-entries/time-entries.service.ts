import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTimeEntryDto } from './dto/create-time-entry.dto';
import { UpdateTimeEntryDto } from './dto/update-time-entry.dto';
import type { User, TimeEntry, Task, ProjectMember } from '@prisma/client';

const USER_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} as const;

@Injectable()
export class TimeEntriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  private async getTaskInProject(
    projectId: string,
    taskId: string,
  ): Promise<Task> {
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

  private async getTimeEntryInProject(
    projectId: string,
    timeEntryId: string,
  ): Promise<TimeEntry> {
    const entry = await this.prisma.timeEntry.findFirst({
      where: {
        id: timeEntryId,
        projectId,
      },
    });

    if (!entry) {
      throw new NotFoundException('Time entry not found');
    }

    return entry;
  }

  async create(
    user: User,
    projectId: string,
    taskId: string,
    dto: CreateTimeEntryDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTaskInProject(projectId, taskId);

    if (dto.loggedAt) {
      const loggedDate = new Date(dto.loggedAt);
      if (loggedDate > new Date()) {
        throw new BadRequestException('Cannot log time in the future');
      }
    }

    return this.prisma.timeEntry.create({
      data: {
        projectId,
        taskId,
        userId: user.id,
        durationMinutes: dto.durationMinutes,
        description: dto.description,
        loggedAt: dto.loggedAt ? new Date(dto.loggedAt) : new Date(),
      },
      include: USER_INCLUDE,
    });
  }

  async findAllForTask(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    await this.getTaskInProject(projectId, taskId);

    return this.prisma.timeEntry.findMany({
      where: { taskId },
      orderBy: { loggedAt: 'desc' },
      include: USER_INCLUDE,
    });
  }

  async findAllForProject(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.timeEntry.findMany({
      where: { projectId },
      orderBy: { loggedAt: 'desc' },
      include: {
        ...USER_INCLUDE,
        task: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
          },
        },
      },
    });
  }

  async update(
    user: User,
    projectId: string,
    timeEntryId: string,
    dto: UpdateTimeEntryDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const entry: TimeEntry = await this.getTimeEntryInProject(
      projectId,
      timeEntryId,
    );

    if (entry.userId !== user.id) {
      const member: ProjectMember | null =
        await this.prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId,
              userId: user.id,
            },
          },
        });

      if (member?.role !== 'owner') {
        throw new ForbiddenException('You can only edit your own time entries');
      }
    }

    if (dto.loggedAt) {
      const loggedDate = new Date(dto.loggedAt);
      if (loggedDate > new Date()) {
        throw new BadRequestException('Cannot log time in the future');
      }
    }

    return this.prisma.timeEntry.update({
      where: { id: timeEntryId },
      data: {
        durationMinutes: dto.durationMinutes,
        description: dto.description,
        loggedAt: dto.loggedAt ? new Date(dto.loggedAt) : undefined,
      },
      include: USER_INCLUDE,
    });
  }

  async remove(
    user: User,
    projectId: string,
    timeEntryId: string,
  ): Promise<{ success: boolean }> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const entry: TimeEntry = await this.getTimeEntryInProject(
      projectId,
      timeEntryId,
    );

    const isAuthor = entry.userId === user.id;

    const member: ProjectMember | null =
      await this.prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: user.id,
          },
        },
      });

    const isOwner = member?.role === 'owner';

    if (!isAuthor && !isOwner) {
      throw new ForbiddenException('You can only delete your own time entries');
    }

    await this.prisma.timeEntry.delete({
      where: { id: timeEntryId },
    });

    return { success: true };
  }

  async getTimeSpentForTask(
    projectId: string,
    taskId: string,
  ): Promise<number> {
    const result = await this.prisma.timeEntry.aggregate({
      where: {
        projectId,
        taskId,
      },
      _sum: {
        durationMinutes: true,
      },
    });

    return result._sum.durationMinutes ?? 0;
  }
}
