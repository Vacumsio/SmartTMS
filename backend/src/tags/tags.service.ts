import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import type { User } from '@prisma/client';

@Injectable()
export class TagsService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
  ) {}

  private async getTagInProject(projectId: string, tagId: string) {
    const tag = await this.prisma.tag.findFirst({
      where: {
        id: tagId,
        projectId,
      },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return tag;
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

  async create(user: User, projectId: string, dto: CreateTagDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const existing = await this.prisma.tag.findUnique({
      where: {
        projectId_name: {
          projectId,
          name: dto.name,
        },
      },
    });

    if (existing) {
      throw new ConflictException('Tag with this name already exists');
    }

    return this.prisma.tag.create({
      data: {
        projectId,
        name: dto.name,
        color: dto.color,
        createdById: user.id,
      },
    });
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.tag.findMany({
      where: { projectId },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(user: User, projectId: string, tagId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.getTagInProject(projectId, tagId);
  }

  async update(
    user: User,
    projectId: string,
    tagId: string,
    dto: UpdateTagDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTagInProject(projectId, tagId);

    if (dto.name) {
      const existing = await this.prisma.tag.findUnique({
        where: {
          projectId_name: {
            projectId,
            name: dto.name,
          },
        },
      });

      if (existing && existing.id !== tagId) {
        throw new ConflictException('Tag with this name already exists');
      }
    }

    return this.prisma.tag.update({
      where: { id: tagId },
      data: {
        name: dto.name,
        color: dto.color,
      },
    });
  }

  async remove(user: User, projectId: string, tagId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTagInProject(projectId, tagId);

    await this.prisma.tag.delete({ where: { id: tagId } });

    return { success: true };
  }

  async addTagToTask(
    user: User,
    projectId: string,
    taskId: string,
    tagId: string,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTaskInProject(projectId, taskId);
    await this.getTagInProject(projectId, tagId);

    const existing = await this.prisma.taskTag.findUnique({
      where: {
        taskId_tagId: {
          taskId,
          tagId,
        },
      },
    });

    if (existing) {
      throw new ConflictException('Tag is already assigned to this task');
    }

    await this.prisma.taskTag.create({
      data: {
        taskId,
        tagId,
      },
    });

    return { success: true };
  }

  async removeTagFromTask(
    user: User,
    projectId: string,
    taskId: string,
    tagId: string,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTaskInProject(projectId, taskId);
    await this.getTagInProject(projectId, tagId);

    const existing = await this.prisma.taskTag.findUnique({
      where: {
        taskId_tagId: {
          taskId,
          tagId,
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Tag is not assigned to this task');
    }

    await this.prisma.taskTag.delete({
      where: { id: existing.id },
    });

    return { success: true };
  }

  async getTaskTags(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    await this.getTaskInProject(projectId, taskId);

    const taskTags = await this.prisma.taskTag.findMany({
      where: { taskId },
      include: {
        tag: true,
      },
    });

    return taskTags.map((taskTag) => taskTag.tag);
  }
}
