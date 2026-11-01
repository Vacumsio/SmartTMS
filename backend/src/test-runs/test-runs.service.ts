import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTestRunDto } from './dto/create-test-run.dto';
import { UpdateTestRunDto } from './dto/update-test-run.dto';
import { AddTestRunResultDto } from './dto/add-test-run-result.dto';
import {
  TestRunSource,
  TestRunStatus,
  TestResultStatus,
  User,
} from '@prisma/client';

@Injectable()
export class TestRunsService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
  ) {}

  private async validateTestCasesBelongToProject(
    projectId: string,
    testCaseIds: string[],
  ): Promise<void> {
    if (testCaseIds.length === 0) return;

    const count = await this.prisma.testCase.count({
      where: {
        id: { in: testCaseIds },
        projectId,
      },
    });

    if (count !== testCaseIds.length) {
      throw new BadRequestException(
        'One or more test cases do not belong to this project',
      );
    }
  }

  private async calculateCounts(testRunId: string) {
    const items = await this.prisma.testRunItem.findMany({
      where: { testRunId },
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
      counts[item.status] = (counts[item.status] || 0) + 1;
    }

    return {
      total: items.length,
      passed: counts.passed,
      failed: counts.failed,
      blocked: counts.blocked,
      skipped: counts.skipped,
      retest: counts.retest,
    };
  }

  async create(user: User, projectId: string, dto: CreateTestRunDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    if (dto.items && dto.items.length > 0) {
      const testCaseIds = dto.items.map((item) => item.testCaseId);
      await this.validateTestCasesBelongToProject(projectId, testCaseIds);
    }

    const testRun = await this.prisma.testRun.create({
      data: {
        projectId,
        name: dto.name,
        source: dto.source ?? TestRunSource.MANUAL,
        status: dto.status ?? TestRunStatus.CREATED,
        pipelineId: dto.pipelineId,
        jobId: dto.ciJobId,
        startedAt: dto.startedAt ? new Date(dto.startedAt) : undefined,
        finishedAt: dto.finishedAt ? new Date(dto.finishedAt) : undefined,
        createdById: user.id,
        items: dto.items
          ? {
              create: dto.items.map((item) => ({
                testCaseId: item.testCaseId,
                status: item.status,
                durationMs: item.durationMs,
                errorMessage: item.errorMessage,
                externalTestId: item.externalTestId,
                executedAt: item.executedAt
                  ? new Date(item.executedAt)
                  : undefined,
              })),
            }
          : undefined,
      },
    });

    return this.findOne(user, projectId, testRun.id);
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.testRun.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(user: User, projectId: string, testRunId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const testRun = await this.prisma.testRun.findFirst({
      where: { id: testRunId, projectId },
      include: {
        items: {
          include: {
            testCase: {
              select: {
                id: true,
                title: true,
                externalId: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!testRun) {
      throw new NotFoundException('Test run not found');
    }

    const counts = await this.calculateCounts(testRun.id);

    return {
      ...testRun,
      counts,
    };
  }

  async update(
    user: User,
    projectId: string,
    testRunId: string,
    dto: UpdateTestRunDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, testRunId);

    return this.prisma.testRun.update({
      where: { id: testRunId },
      data: {
        name: dto.name,
        status: dto.status,
        startedAt: dto.startedAt ? new Date(dto.startedAt) : undefined,
        finishedAt: dto.finishedAt ? new Date(dto.finishedAt) : undefined,
      },
    });
  }

  async remove(user: User, projectId: string, testRunId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, testRunId);

    await this.prisma.testRun.delete({ where: { id: testRunId } });

    return { success: true };
  }

  async addResult(
    user: User,
    projectId: string,
    testRunId: string,
    dto: AddTestRunResultDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const testRun = await this.findOne(user, projectId, testRunId);

    await this.validateTestCasesBelongToProject(projectId, [dto.testCaseId]);

    // Идемпотентность: если результат для этого тест-кейса уже есть, обновляем его
    const existingItem = await this.prisma.testRunItem.findUnique({
      where: {
        testRunId_testCaseId: {
          testRunId,
          testCaseId: dto.testCaseId,
        },
      },
    });

    if (existingItem) {
      await this.prisma.testRunItem.update({
        where: { id: existingItem.id },
        data: {
          status: dto.status,
          durationMs: dto.durationMs,
          errorMessage: dto.errorMessage,
          externalTestId: dto.externalTestId,
          executedAt: dto.executedAt ? new Date(dto.executedAt) : undefined,
        },
      });
    } else {
      await this.prisma.testRunItem.create({
        data: {
          testRunId,
          testCaseId: dto.testCaseId,
          status: dto.status,
          durationMs: dto.durationMs,
          errorMessage: dto.errorMessage,
          externalTestId: dto.externalTestId,
          executedAt: dto.executedAt ? new Date(dto.executedAt) : undefined,
        },
      });
    }

    // Возвращаем обновлённый прогон с подсчётами
    return this.findOne(user, projectId, testRunId);
  }
}
