import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { PrismaModule } from './common/prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { TasksModule } from './tasks/tasks.module';
import { SprintsModule } from './sprints/sprints.module';
import { TestSuitesModule } from './test-suites/test-suites.module';
import { TestCasesModule } from './test-cases/test-cases.module';
import { TestRunsModule } from './test-runs/test-runs.module';
import { CiModule } from './ci/ci.module';
import { EncryptionModule } from './common/encryption/encryption.module';
import { UsersModule } from './users/users.module';
import { TraceabilityModule } from './traceability/traceability.module';
import { TagsModule } from './tags/tags.module';
import { CommentsModule } from './comments/comments.module';
import { AttachmentsModule } from './attachments/attachments.module';
import { TimeEntriesModule } from './time-entries/time-entries.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { NotificationsModule } from './notifications/notifications.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().required(),
        TOKEN_HASH_SECRET: Joi.string().required(),
        CI_OUTBOUND_ENCRYPTION_KEY: Joi.string().required(),
        PORT: Joi.number().default(3000),
        FRONTEND_URL: Joi.string().default('http://localhost:5173'),
      }),
    }),
    EncryptionModule,
    PrismaModule,
    HealthModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    TasksModule,
    SprintsModule,
    TestSuitesModule,
    TestCasesModule,
    TestRunsModule,
    CiModule,
    TraceabilityModule,
    TagsModule,
    CommentsModule,
    AttachmentsModule,
    TimeEntriesModule,
    AuditLogsModule,
    NotificationsModule,
    DashboardModule,
  ],
})
export class AppModule {}
