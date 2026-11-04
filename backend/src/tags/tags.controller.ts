import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { TagsService } from './tags.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Post('tags')
  create(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateTagDto,
  ) {
    return this.tagsService.create(user, projectId, dto);
  }

  @Get('tags')
  findAll(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.tagsService.findAll(user, projectId);
  }

  @Get('tags/:tagId')
  findOne(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    return this.tagsService.findOne(user, projectId, tagId);
  }

  @Patch('tags/:tagId')
  update(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
    @Body() dto: UpdateTagDto,
  ) {
    return this.tagsService.update(user, projectId, tagId, dto);
  }

  @Delete('tags/:tagId')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    return this.tagsService.remove(user, projectId, tagId);
  }

  @Post('tasks/:taskId/tags/:tagId')
  addTagToTask(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    return this.tagsService.addTagToTask(user, projectId, taskId, tagId);
  }

  @Delete('tasks/:taskId/tags/:tagId')
  removeTagFromTask(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    return this.tagsService.removeTagFromTask(user, projectId, taskId, tagId);
  }

  @Get('tasks/:taskId/tags')
  getTaskTags(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.tagsService.getTaskTags(user, projectId, taskId);
  }
}
