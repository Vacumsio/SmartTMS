import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common'; // Убрали Query, так как он не используется
import type { User } from '@prisma/client';
import { TasksService } from './tasks.service';
import { TaskLinksService } from '../tasks/task-links.service';
import { AiService } from '../ai/ai.service';
import { ProjectsService } from '../projects/projects.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { AddTaskToSprintDto } from '../sprints/dto/add-task-to-sprint.dto';
import { CreateTaskLinkDto } from '../tasks/dto/create-task-link.dto';

@Controller('projects/:projectId/tasks')
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly taskLinksService: TaskLinksService,
    private readonly aiService: AiService,
    private readonly projectsService: ProjectsService,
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

  @Get(':taskId')
  findOne(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.findOne(user, projectId, taskId);
  }

  @Patch(':taskId')
  update(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(user, projectId, taskId, dto);
  }

  @Delete(':taskId')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.remove(user, projectId, taskId);
  }

  @Patch(':taskId/move')
  move(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: MoveTaskDto,
  ) {
    return this.tasksService.move(user, projectId, taskId, dto);
  }

  @Post(':taskId/sprint')
  addToSprint(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: AddTaskToSprintDto,
  ) {
    return this.tasksService.addToSprint(user, projectId, taskId, dto);
  }

  @Delete(':taskId/sprint')
  removeFromSprint(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.removeFromSprint(user, projectId, taskId);
  }

  // --- Task Links ---

  @Post(':taskId/links')
  createLink(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: CreateTaskLinkDto,
  ) {
    return this.taskLinksService.create(user, projectId, taskId, dto);
  }

  @Get(':taskId/links')
  findLinks(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.taskLinksService.findAll(user, projectId, taskId);
  }

  @Delete(':taskId/links/:linkId')
  removeLink(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
  ) {
    return this.taskLinksService.remove(user, projectId, taskId, linkId);
  }

  // --- AI Suggestions (NEW) ---

  @Get(':taskId/suggestions')
  async getSuggestions(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    // Проверяем права доступа: только member или owner могут получать рекомендации
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const suggestions = await this.aiService.findSimilarTestCases(
      projectId,
      taskId,
    );

    return { suggestions };
  }
}
