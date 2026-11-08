import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { TaskLinksService } from './task-links.service';
import { ProjectsModule } from '../projects/projects.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [ProjectsModule, AuditLogsModule, NotificationsModule],
  controllers: [TasksController],
  providers: [TasksService, TaskLinksService],
  exports: [TasksService, TaskLinksService],
})
export class TasksModule {}
