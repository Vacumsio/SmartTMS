import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { TaskStatus, Priority, User } from '@prisma/client';

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
  ) {}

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

  async create(user: User, projectId: string, dto: CreateTaskDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const status = dto.status ?? TaskStatus.TODO;
    const sortOrder =
      dto.sortOrder ?? (await this.getNextSortOrder(projectId, status));

    return this.prisma.task.create({
      data: {
        projectId,
        title: dto.title,
        description: dto.description,
        status,
        priority: dto.priority ?? Priority.MEDIUM,
        assigneeId: dto.assigneeId,
        createdById: user.id,
        sortOrder,
      },
    });
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.task.findMany({
      where: { projectId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async findOne(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, projectId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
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

    await this.findOne(user, projectId, taskId);

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        assigneeId: dto.assigneeId,
        sortOrder: dto.sortOrder,
      },
    });
  }

  async move(user: User, projectId: string, taskId: string, dto: MoveTaskDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, taskId);

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        status: dto.status,
        sortOrder: dto.sortOrder,
      },
    });
  }

  async remove(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, taskId);

    await this.prisma.task.delete({ where: { id: taskId } });

    return { success: true };
  }
}
