import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { TaskLinksService } from './task-links.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { ProjectsModule } from '../projects/projects.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    PrismaModule,
    ProjectsModule,
    AuditLogsModule,
    NotificationsModule,
    AiModule,
  ],
  controllers: [TasksController],
  providers: [TasksService, TaskLinksService],
})
export class TasksModule {}
