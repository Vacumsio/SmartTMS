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
import { CiOutboundService } from './ci-outbound.service';
import { CreateCiIntegrationDto } from './dto/create-ci-integration.dto';
import { UpdateCiIntegrationDto } from './dto/update-ci-integration.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId/ci-integrations')
export class CiOutboundController {
  constructor(private readonly ciOutboundService: CiOutboundService) {}

  @Post()
  create(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateCiIntegrationDto,
  ) {
    return this.ciOutboundService.create(user, projectId, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.ciOutboundService.findAll(user, projectId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) integrationId: string,
  ) {
    return this.ciOutboundService.findOne(user, projectId, integrationId);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) integrationId: string,
    @Body() dto: UpdateCiIntegrationDto,
  ) {
    return this.ciOutboundService.update(user, projectId, integrationId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) integrationId: string,
  ) {
    return this.ciOutboundService.remove(user, projectId, integrationId);
  }

  @Post(':id/trigger')
  trigger(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) integrationId: string,
  ) {
    return this.ciOutboundService.trigger(user, projectId, integrationId);
  }
}
