import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { TraceabilityService } from './traceability.service';
import { CreateRequirementLinkDto } from './dto/create-requirement-link.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId/traceability')
export class TraceabilityController {
  constructor(private readonly traceabilityService: TraceabilityService) {}

  @Post()
  createLink(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateRequirementLinkDto,
  ) {
    return this.traceabilityService.createLink(user, projectId, dto);
  }

  @Delete(':linkId')
  removeLink(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
  ) {
    return this.traceabilityService.removeLink(user, projectId, linkId);
  }

  @Get()
  getMatrix(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.traceabilityService.getMatrix(user, projectId);
  }

  @Get('tasks/:taskId')
  getTestCasesForTask(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.traceabilityService.getTestCasesForTask(
      user,
      projectId,
      taskId,
    );
  }

  @Get('test-cases/:testCaseId')
  getTasksForTestCase(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('testCaseId', ParseUUIDPipe) testCaseId: string,
  ) {
    return this.traceabilityService.getTasksForTestCase(
      user,
      projectId,
      testCaseId,
    );
  }
}
