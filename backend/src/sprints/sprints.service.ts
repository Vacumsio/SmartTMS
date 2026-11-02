import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';
import { SprintStatus } from '@prisma/client';
import type { User } from '@prisma/client';

@Injectable()
export class SprintsService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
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

  private async assertNoActiveSprint(projectId: string) {
    const activeSprint = await this.prisma.sprint.findFirst({
      where: {
        projectId,
        status: SprintStatus.ACTIVE,
      },
    });

    if (activeSprint) {
      throw new ConflictException(
        `Project already has an active sprint: "${activeSprint.name}". Complete it first.`,
      );
    }
  }

  async create(user: User, projectId: string, dto: CreateSprintDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const sprint = await this.prisma.sprint.create({
      data: {
        projectId,
        name: dto.name,
        goal: dto.goal,
        status: SprintStatus.PLANNED,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    return sprint;
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.sprint.findMany({
      where: { projectId },
      orderBy: [{ createdAt: 'desc' }],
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
      throw new BadRequestException(
        'Only PLANNED sprints can be updated. Active or completed sprints are locked.',
      );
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
      throw new BadRequestException(
        'Only PLANNED sprints can be deleted. Active or completed sprints cannot be removed.',
      );
    }

    await this.prisma.sprint.delete({ where: { id: sprintId } });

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

    await this.assertNoActiveSprint(projectId);

    return this.prisma.sprint.update({
      where: { id: sprintId },
      data: {
        status: SprintStatus.ACTIVE,
        startDate: sprint.startDate ?? new Date(),
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });
  }

  async complete(
    user: User,
    projectId: string,
    sprintId: string,
    moveToBacklog: boolean = true,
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

    return this.findOne(user, projectId, sprintId);
  }
}
