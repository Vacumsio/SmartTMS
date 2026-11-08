import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { ProjectMembersController } from './project-members.controller';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  controllers: [ProjectsController, ProjectMembersController],
  imports: [AuditLogsModule],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
