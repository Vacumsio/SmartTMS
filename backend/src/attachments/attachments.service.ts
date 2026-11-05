import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { User, TaskAttachment, Task, ProjectMember } from '@prisma/client';
import type { DownloadInfo } from './interfaces/download-info.interface';

@Injectable()
export class AttachmentsService {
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

  private async getAttachmentInProject(
    projectId: string,
    attachmentId: string,
  ): Promise<TaskAttachment> {
    const attachment = await this.prisma.taskAttachment.findFirst({
      where: {
        id: attachmentId,
        projectId,
      },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    return attachment;
  }

  async upload(
    user: User,
    projectId: string,
    taskId: string,
    file: Express.Multer.File,
  ): Promise<TaskAttachment> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTaskInProject(projectId, taskId);

    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const maxSize = 10 * 1024 * 1024; // 10 MB
    if (file.size > maxSize) {
      throw new BadRequestException('File size exceeds 10 MB limit');
    }

    // Multer декодирует originalname как latin1, для кириллицы нужно
    // принудительно декодировать из latin1 в utf-8
    const originalName = Buffer.from(file.originalname, 'latin1').toString(
      'utf8',
    );

    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const projectDir = path.join(uploadsDir, projectId);
    if (!fs.existsSync(projectDir)) {
      fs.mkdirSync(projectDir, { recursive: true });
    }

    const fileExtension = path.extname(originalName);
    const storedFileName = `${file.filename}${fileExtension}`;
    const filePath = path.join(projectDir, storedFileName);

    fs.renameSync(file.path, filePath);

    return this.prisma.taskAttachment.create({
      data: {
        projectId,
        taskId,
        fileName: storedFileName,
        originalName,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath: filePath,
        uploadedById: user.id,
      },
    });
  }

  async findAllForTask(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    await this.getTaskInProject(projectId, taskId);

    return this.prisma.taskAttachment.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      include: {
        uploadedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async getDownloadPath(
    user: User,
    projectId: string,
    attachmentId: string,
  ): Promise<DownloadInfo> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const attachment: TaskAttachment = await this.getAttachmentInProject(
      projectId,
      attachmentId,
    );

    const storagePath: string = attachment.storagePath;

    if (!fs.existsSync(storagePath)) {
      throw new NotFoundException('File not found on disk');
    }

    return {
      filePath: storagePath,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
    };
  }

  async remove(
    user: User,
    projectId: string,
    attachmentId: string,
  ): Promise<{ success: boolean }> {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const attachment: TaskAttachment = await this.getAttachmentInProject(
      projectId,
      attachmentId,
    );

    const isUploader = attachment.uploadedById === user.id;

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

    if (!isUploader && !isOwner) {
      throw new ForbiddenException('You can only delete your own attachments');
    }

    const storagePath: string = attachment.storagePath;

    if (fs.existsSync(storagePath)) {
      fs.unlinkSync(storagePath);
    }

    await this.prisma.taskAttachment.delete({
      where: { id: attachmentId },
    });

    return { success: true };
  }
}
