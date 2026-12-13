import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { hashToken } from '../common/utils/hash.util';
import { ConfigService } from '@nestjs/config';
import { CiInboundDto } from './dto/ci-inbound.dto';
import { TestRunStatus, TestResultStatus } from '@prisma/client';

@Injectable()
export class CiService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async handleInbound(projectKey: string, token: string, dto: CiInboundDto) {
    // 1. Найти проект по ключу
    const project = await this.prisma.project.findUnique({
      where: { key: projectKey },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // 2. Проверить токен
    if (!token) {
      throw new UnauthorizedException('Missing X-CI-Token header');
    }

    const secret = this.config.get<string>('TOKEN_HASH_SECRET');
    const providedHash = hashToken(token, secret!);

    if (providedHash !== project.inboundTokenHash) {
      throw new UnauthorizedException('Invalid CI token');
    }

    // 3. Проверить дубликаты external_test_id в массиве
    const externalIds = dto.results.map((r) => r.external_test_id);
    const uniqueExternalIds = Array.from(new Set(externalIds));

    if (uniqueExternalIds.length !== externalIds.length) {
      throw new BadRequestException(
        'Duplicate external_test_id in results array',
      );
    }

    // 4. Найти соответствующие тест-кейсы
    const testCases = await this.prisma.testCase.findMany({
      where: {
        projectId: project.id,
        externalId: { in: uniqueExternalIds },
      },
      select: { id: true, externalId: true },
    });

    const testCaseMap = new Map<string, string>();
    for (const tc of testCases) {
      if (tc.externalId) {
        testCaseMap.set(tc.externalId, tc.id);
      }
    }

    // 5. Проверить неразрешённые идентификаторы
    const unresolved = uniqueExternalIds.filter((id) => !testCaseMap.has(id));

    if (unresolved.length > 0) {
      throw new UnprocessableEntityException({
        message: 'Unresolved external test IDs',
        unresolved,
      });
    }

    // 6. Сформировать внешний ключ для идемпотентности
    const externalKey = `${dto.pipeline_id}:${dto.job_id}`;

    // 7. Найти существующий прогон или создать новый
    let testRun = await this.prisma.testRun.findFirst({
      where: {
        projectId: project.id,
        externalKey,
      },
    });

    if (testRun) {
      // Обновляем существующий прогон и полностью заменяем результаты
      const existingRunId = testRun.id;

      await this.prisma.$transaction(async (tx) => {
        await tx.testRunItem.deleteMany({
          where: { testRunId: existingRunId },
        });

        await tx.testRunItem.createMany({
          data: dto.results.map((result) => ({
            testRunId: existingRunId,
            testCaseId: testCaseMap.get(result.external_test_id)!,
            status: result.status,
            durationMs: result.duration_ms,
            errorMessage: result.error_message,
            externalTestId: result.external_test_id,
            executedAt: result.executed_at
              ? new Date(result.executed_at)
              : undefined,
          })),
        });

        testRun = await tx.testRun.update({
          where: { id: existingRunId },
          data: {
            status: TestRunStatus.COMPLETED,
            startedAt: dto.started_at ? new Date(dto.started_at) : undefined,
            finishedAt: dto.finished_at ? new Date(dto.finished_at) : undefined,
          },
        });
      });
    } else {
      // Создаём новый прогон
      testRun = await this.prisma.testRun.create({
        data: {
          projectId: project.id,
          name: `CI Run ${dto.pipeline_id}:${dto.job_id}`,
          source: 'CI',
          status: TestRunStatus.COMPLETED,
          pipelineId: dto.pipeline_id,
          jobId: dto.job_id,
          externalKey,
          startedAt: dto.started_at ? new Date(dto.started_at) : undefined,
          finishedAt: dto.finished_at ? new Date(dto.finished_at) : undefined,
          items: {
            create: dto.results.map((result) => ({
              testCaseId: testCaseMap.get(result.external_test_id)!,
              status: result.status,
              durationMs: result.duration_ms,
              errorMessage: result.error_message,
              externalTestId: result.external_test_id,
              executedAt: result.executed_at
                ? new Date(result.executed_at)
                : undefined,
            })),
          },
        },
      });
    }

    // 8. Подсчитать статистику
    const items = await this.prisma.testRunItem.findMany({
      where: { testRunId: testRun.id },
      select: { status: true },
    });

    const counts: Record<string, number> = {
      passed: 0,
      failed: 0,
      blocked: 0,
      skipped: 0,
      retest: 0,
    };

    for (const item of items) {
      const status = item.status.toLowerCase();
      counts[status] = (counts[status] || 0) + 1;
    }

    return {
      test_run_id: testRun.id,
      total: dto.results.length,
      matched: dto.results.length,
      unresolved: 0,
      counts: {
        total: items.length,
        passed: counts.passed,
        failed: counts.failed,
        blocked: counts.blocked,
        skipped: counts.skipped,
        retest: counts.retest,
      },
    };
  }
}
