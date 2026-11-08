import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { AuditLogsService, AuditLogFilters } from './audit-logs.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('projects/:projectId/audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  private parseOptionalInt(
    value: string | undefined,
    field: string,
  ): number | undefined {
    if (value === undefined || value === '') {
      return undefined;
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed < 0) {
      throw new BadRequestException(`${field} must be a non-negative integer`);
    }

    return parsed;
  }

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query('entityType') entityType?: string,
    @Query('action') action?: string,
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
      limit: this.parseOptionalInt(limit, 'limit'),
      offset: this.parseOptionalInt(offset, 'offset'),
    };

    return this.auditLogsService.findAll(user, projectId, filters);
  }

  @Get('entity/:entityType/:entityId')
  findForEntity(
    @CurrentUser() user: User,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('entityType') entityType: string,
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
