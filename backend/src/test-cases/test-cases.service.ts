import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTestCaseDto } from './dto/create-test-case.dto';
import { UpdateTestCaseDto } from './dto/update-test-case.dto';

import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditEntityType, AuditAction, Prisma } from '@prisma/client';
import { AiService } from '../ai/ai.service';
import type { User } from '@prisma/client';

/** Type guard: узкий тип для обработки ошибок Prisma вместо `any`. */
function isPrismaKnownError(
  e: unknown,
): e is Prisma.PrismaClientKnownRequestError {
  return e instanceof Prisma.PrismaClientKnownRequestError;
}

@Injectable()
export class TestCasesService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
    private readonly auditLogsService: AuditLogsService,
    private readonly aiService: AiService,
  ) {}

  async create(user: User, projectId: string, dto: CreateTestCaseDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    if (dto.suiteId) {
      const suite = await this.prisma.testSuite.findFirst({
        where: { id: dto.suiteId, projectId },
      });
      if (!suite) {
        throw new NotFoundException('Test suite not found in this project');
      }
    }

    try {
      const testCase = await this.prisma.testCase.create({
        data: {
          projectId,
          title: dto.title,
          description: dto.description,
          preconditions: dto.preconditions,
          externalId: dto.externalId,
          priority: dto.priority,
          suiteId: dto.suiteId,
          createdById: user.id,
          steps: dto.steps
            ? {
                create: dto.steps.map((step) => ({
                  stepNumber: step.stepNumber,
                  action: step.action,
                  expectedResult: step.expectedResult,
                  testData: step.testData,
                })),
              }
            : undefined,
        },
        include: {
          steps: true,
        },
      });

      await this.auditLogsService.log({
        projectId,
        userId: user.id,
        entityType: AuditEntityType.TEST_CASE,
        entityId: testCase.id,
        action: AuditAction.CREATE,
        changes: null,
      });

      // Генерируем эмбеддинг сразу при создании, иначе новый тест-кейс
      // не будет участвовать в kNN-выборке и не появится в suggestions
      // до ручного запуска populate-vectors.
      await this.aiService.updateTestCaseEmbedding(
        testCase.id,
        testCase.title,
        testCase.description,
      );

      return testCase;
    } catch (error: unknown) {
      if (isPrismaKnownError(error) && error.code === 'P2002') {
        throw new ConflictException(
          'externalId must be unique within the project',
        );
      }
      throw error;
    }
  }

  async findAll(user: User, projectId: string, suiteId?: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    return this.prisma.testCase.findMany({
      where: {
        projectId,
        ...(suiteId ? { suiteId } : {}),
      },
      orderBy: { createdAt: 'asc' },
      include: {
        steps: true,
      },
    });
  }

  async findOne(user: User, projectId: string, testCaseId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const testCase = await this.prisma.testCase.findFirst({
      where: { id: testCaseId, projectId },
      include: {
        steps: true,
      },
    });

    if (!testCase) {
      throw new NotFoundException('Test case not found');
    }

    return testCase;
  }

  async update(
    user: User,
    projectId: string,
    testCaseId: string,
    dto: UpdateTestCaseDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, testCaseId);

    if (dto.suiteId) {
      const suite = await this.prisma.testSuite.findFirst({
        where: { id: dto.suiteId, projectId },
      });
      if (!suite) {
        throw new NotFoundException('Test suite not found in this project');
      }
    }

    try {
      if (dto.steps) {
        await this.prisma.$transaction([
          this.prisma.testCaseStep.deleteMany({
            where: { testCaseId },
          }),
          this.prisma.testCase.update({
            where: { id: testCaseId },
            data: {
              title: dto.title,
              description: dto.description,
              preconditions: dto.preconditions,
              externalId: dto.externalId,
              priority: dto.priority,
              suiteId: dto.suiteId,
              steps: {
                create: dto.steps.map((step) => ({
                  stepNumber: step.stepNumber,
                  action: step.action,
                  expectedResult: step.expectedResult,
                  testData: step.testData,
                })),
              },
            },
            include: { steps: true },
          }),
        ]);

        const result = await this.findOne(user, projectId, testCaseId);

        // Обновляем эмбеддинг, если изменились title или description
        if (dto.title !== undefined || dto.description !== undefined) {
          await this.aiService.updateTestCaseEmbedding(
            result.id,
            result.title,
            result.description,
          );
        }

        return result;
      }

      const result = await this.prisma.testCase.update({
        where: { id: testCaseId },
        data: {
          title: dto.title,
          description: dto.description,
          preconditions: dto.preconditions,
          externalId: dto.externalId,
          priority: dto.priority,
          suiteId: dto.suiteId,
        },
        include: { steps: true },
      });

      if (dto.title !== undefined || dto.description !== undefined) {
        await this.aiService.updateTestCaseEmbedding(
          result.id,
          result.title,
          result.description,
        );
      }

      return result;
    } catch (error: unknown) {
      if (isPrismaKnownError(error) && error.code === 'P2002') {
        throw new ConflictException(
          'externalId must be unique within the project',
        );
      }
      throw error;
    }
  }

  async remove(user: User, projectId: string, testCaseId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const existing = await this.findOne(user, projectId, testCaseId);

    await this.prisma.testCase.delete({ where: { id: testCaseId } });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.TEST_CASE,
      entityId: testCaseId,
      action: AuditAction.DELETE,
      changes: {
        title: { old: existing.title, new: null },
      },
    });

    return { success: true };
  }
}
