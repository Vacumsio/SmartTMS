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
import { TimeEntriesService } from './time-entries.service';
import { CreateTimeEntryDto } from './dto/create-time-entry.dto';
import { UpdateTimeEntryDto } from './dto/update-time-entry.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId')
export class TimeEntriesController {
  constructor(private readonly timeEntriesService: TimeEntriesService) {}

  @Post('tasks/:taskId/time-entries')
  create(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: CreateTimeEntryDto,
  ) {
    return this.timeEntriesService.create(user, projectId, taskId, dto);
  }

  @Get('tasks/:taskId/time-entries')
  findAllForTask(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.timeEntriesService.findAllForTask(user, projectId, taskId);
  }

  @Get('time-entries')
  findAllForProject(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.timeEntriesService.findAllForProject(user, projectId);
  }

  @Patch('time-entries/:timeEntryId')
  update(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('timeEntryId', ParseUUIDPipe) timeEntryId: string,
    @Body() dto: UpdateTimeEntryDto,
  ) {
    return this.timeEntriesService.update(user, projectId, timeEntryId, dto);
  }

  @Delete('time-entries/:timeEntryId')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('timeEntryId', ParseUUIDPipe) timeEntryId: string,
  ) {
    return this.timeEntriesService.remove(user, projectId, timeEntryId);
  }
}
