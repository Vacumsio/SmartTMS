import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { TestCasesService } from './test-cases.service';
import { CreateTestCaseDto } from './dto/create-test-case.dto';
import { UpdateTestCaseDto } from './dto/update-test-case.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId/test-cases')
export class TestCasesController {
  constructor(private readonly testCasesService: TestCasesService) {}

  @Post()
  create(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateTestCaseDto,
  ) {
    return this.testCasesService.create(user, projectId, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query('suiteId') suiteId?: string,
  ) {
    return this.testCasesService.findAll(user, projectId, suiteId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) testCaseId: string,
  ) {
    return this.testCasesService.findOne(user, projectId, testCaseId);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) testCaseId: string,
    @Body() dto: UpdateTestCaseDto,
  ) {
    return this.testCasesService.update(user, projectId, testCaseId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) testCaseId: string,
  ) {
    return this.testCasesService.remove(user, projectId, testCaseId);
  }
}
