import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import {
  NotificationsService,
  CreateNotificationInput,
} from '../notifications/notifications.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { NotificationType } from '@prisma/client';
import type { User } from '@prisma/client';

@Injectable()
export class CommentsService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
    private readonly notificationsService: NotificationsService,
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

  private async getCommentInProject(projectId: string, commentId: string) {
    const comment = await this.prisma.taskComment.findFirst({
      where: {
        id: commentId,
        projectId,
      },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    return comment;
  }

  async create(
    user: User,
    projectId: string,
    taskId: string,
    dto: CreateCommentDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const task = await this.getTaskInProject(projectId, taskId);

    const comment = await this.prisma.taskComment.create({
      data: {
        projectId,
        taskId,
        authorId: user.id,
        body: dto.body,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const recipients = new Set<string>();

    if (task.createdById !== user.id) {
      recipients.add(task.createdById);
    }

    if (task.assigneeId && task.assigneeId !== user.id) {
      recipients.add(task.assigneeId);
    }

    if (recipients.size > 0) {
      const notificationInputs: CreateNotificationInput[] = [];

      for (const recipientId of recipients) {
        notificationInputs.push({
          userId: recipientId,
          projectId,
          type: NotificationType.COMMENT_ADDED,
          title: `New comment on task: ${task.title}`,
          body:
            dto.body.length > 200 ? `${dto.body.slice(0, 200)}...` : dto.body,
          relatedEntityType: 'task',
          relatedEntityId: taskId,
        });
      }

      await this.notificationsService.createMany(notificationInputs);
    }

    return comment;
  }

  async findAll(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    await this.getTaskInProject(projectId, taskId);

    return this.prisma.taskComment.findMany({
      where: { taskId },
      orderBy: { createdAt: 'asc' },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async update(
    user: User,
    projectId: string,
    taskId: string,
    commentId: string,
    dto: UpdateCommentDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const comment = await this.getCommentInProject(projectId, commentId);

    if (comment.taskId !== taskId) {
      throw new NotFoundException('Comment not found for this task');
    }

    if (comment.authorId !== user.id) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    return this.prisma.taskComment.update({
      where: { id: commentId },
      data: {
        body: dto.body,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async remove(
    user: User,
    projectId: string,
    taskId: string,
    commentId: string,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const comment = await this.getCommentInProject(projectId, commentId);

    if (comment.taskId !== taskId) {
      throw new NotFoundException('Comment not found for this task');
    }

    const isAuthor = comment.authorId === user.id;

    const member = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: user.id,
        },
      },
    });

    const isOwner = member?.role === 'owner';

    if (!isAuthor && !isOwner) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.prisma.taskComment.delete({ where: { id: commentId } });

    return { success: true };
  }
}
