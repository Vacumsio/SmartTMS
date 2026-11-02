import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { SprintsService } from './sprints.service';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId/sprints')
export class SprintsController {
  constructor(private readonly sprintsService: SprintsService) {}

  @Post()
  create(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateSprintDto,
  ) {
    return this.sprintsService.create(user, projectId, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.sprintsService.findAll(user, projectId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) sprintId: string,
  ) {
    return this.sprintsService.findOne(user, projectId, sprintId);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) sprintId: string,
    @Body() dto: UpdateSprintDto,
  ) {
    return this.sprintsService.update(user, projectId, sprintId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) sprintId: string,
  ) {
    return this.sprintsService.remove(user, projectId, sprintId);
  }

  @Post(':id/start')
  start(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) sprintId: string,
  ) {
    return this.sprintsService.start(user, projectId, sprintId);
  }

  @Post(':id/complete')
  complete(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) sprintId: string,
    @Query('moveToBacklog') moveToBacklog?: string,
  ) {
    const shouldMoveToBacklog = moveToBacklog !== 'false';
    return this.sprintsService.complete(
      user,
      projectId,
      sprintId,
      shouldMoveToBacklog,
    );
  }
}
