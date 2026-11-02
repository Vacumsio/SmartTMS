import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { TasksService } from './tasks.service';
import { TaskLinksService } from './task-links.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { CreateTaskLinkDto } from './dto/create-task-link.dto';
import { AddTaskToSprintDto } from '../sprints/dto/add-task-to-sprint.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId/tasks')
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly taskLinksService: TaskLinksService,
  ) {}

  @Post()
  create(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasksService.create(user, projectId, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.tasksService.findAll(user, projectId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.findOne(user, projectId, taskId);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(user, projectId, taskId, dto);
  }

  @Patch(':id/move')
  move(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Body() dto: MoveTaskDto,
  ) {
    return this.tasksService.move(user, projectId, taskId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.remove(user, projectId, taskId);
  }

  @Post(':id/links')
  createLink(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Body() dto: CreateTaskLinkDto,
  ) {
    return this.taskLinksService.create(user, projectId, taskId, dto);
  }

  @Get(':id/links')
  findLinks(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.taskLinksService.findAll(user, projectId, taskId);
  }

  @Delete(':id/links/:linkId')
  removeLink(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
  ) {
    return this.taskLinksService.remove(user, projectId, taskId, linkId);
  }

  @Post(':id/sprint')
  addToSprint(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Body() dto: AddTaskToSprintDto,
  ) {
    return this.tasksService.addToSprint(user, projectId, taskId, dto);
  }

  @Delete(':id/sprint')
  removeFromSprint(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.removeFromSprint(user, projectId, taskId);
  }
}
