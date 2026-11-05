import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  ParseUUIDPipe,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import type { Response } from 'express';
import type { User } from '@prisma/client';
import { AttachmentsService } from './attachments.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DownloadInfo } from './interfaces/download-info.interface';

const uploadOptions = {
  storage: diskStorage({
    destination: './uploads/tmp',
    filename: (_req, _file, callback) => {
      callback(null, randomUUID());
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
};

@Controller('projects/:projectId')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post('tasks/:taskId/attachments')
  @UseInterceptors(FileInterceptor('file', uploadOptions))
  @UsePipes(new ValidationPipe({ transform: false, whitelist: false }))
  upload(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    return this.attachmentsService.upload(user, projectId, taskId, file);
  }

  @Get('tasks/:taskId/attachments')
  findAllForTask(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.attachmentsService.findAllForTask(user, projectId, taskId);
  }

  @Get('attachments/:attachmentId/download')
  async download(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @Res() res: Response,
  ): Promise<void> {
    const info: DownloadInfo = await this.attachmentsService.getDownloadPath(
      user,
      projectId,
      attachmentId,
    );

    res.setHeader('Content-Type', info.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(info.originalName)}"`,
    );

    res.sendFile(info.filePath);
  }

  @Delete('attachments/:attachmentId')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ) {
    return this.attachmentsService.remove(user, projectId, attachmentId);
  }
}
