import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { AuditEntityType, AuditAction } from '@prisma/client';
import type { User } from '@prisma/client';
import { AuditLogsService, AuditLogFilters } from './audit-logs.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId/audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query('entityType') entityType?: AuditEntityType,
    @Query('action') action?: AuditAction,
    @Query('userId') userId?: string,
    @Query('entityId') entityId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const filters: AuditLogFilters = {
      entityType,
      action,
      userId,
      entityId,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    };

    return this.auditLogsService.findAll(user, projectId, filters);
  }

  @Get('entity/:entityType/:entityId')
  findForEntity(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('entityType') entityType: AuditEntityType,
    @Param('entityId', ParseUUIDPipe) entityId: string,
  ) {
    return this.auditLogsService.findForEntity(
      user,
      projectId,
      entityType,
      entityId,
    );
  }
}
