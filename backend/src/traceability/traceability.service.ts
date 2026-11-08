import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateRequirementLinkDto } from './dto/create-requirement-link.dto';
import { RequirementLinkType } from '@prisma/client';
import type { User } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditEntityType, AuditAction } from '@prisma/client';

@Injectable()
export class TraceabilityService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async getTaskInProject(projectId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found in this project');
    }

    return task;
  }

  private async getTestCaseInProject(projectId: string, testCaseId: string) {
    const testCase = await this.prisma.testCase.findFirst({
      where: {
        id: testCaseId,
        projectId,
      },
    });

    if (!testCase) {
      throw new NotFoundException('Test case not found in this project');
    }

    return testCase;
  }

  async createLink(
    user: User,
    projectId: string,
    dto: CreateRequirementLinkDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.getTaskInProject(projectId, dto.taskId);
    await this.getTestCaseInProject(projectId, dto.testCaseId);

    const linkType = dto.linkType ?? RequirementLinkType.COVERS;

    const existing = await this.prisma.requirementLink.findUnique({
      where: {
        taskId_testCaseId_linkType: {
          taskId: dto.taskId,
          testCaseId: dto.testCaseId,
          linkType,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        'Link already exists between this task and test case',
      );
    }

    const link = await this.prisma.requirementLink.create({
      data: {
        projectId,
        taskId: dto.taskId,
        testCaseId: dto.testCaseId,
        linkType,
        createdById: user.id,
      },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.REQUIREMENT_LINK,
      entityId: link.id,
      action: AuditAction.CREATE,
      changes: {
        taskId: { old: null, new: dto.taskId },
        testCaseId: { old: null, new: dto.testCaseId },
        linkType: { old: null, new: linkType },
      },
    });

    return link;
  }

  async removeLink(user: User, projectId: string, linkId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const link = await this.prisma.requirementLink.findFirst({
      where: {
        id: linkId,
        projectId,
      },
    });

    if (!link) {
      throw new NotFoundException('Requirement link not found');
    }

    await this.prisma.requirementLink.delete({
      where: { id: linkId },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.REQUIREMENT_LINK,
      entityId: linkId,
      action: AuditAction.DELETE,
      changes: {
        taskId: { old: link.taskId, new: null },
        testCaseId: { old: link.testCaseId, new: null },
        linkType: { old: link.linkType, new: null },
      },
    });

    return { success: true };
  }

  async getMatrix(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const tasks = await this.prisma.task.findMany({
      where: { projectId },
      select: {
        id: true,
        title: true,
        taskType: true,
        status: true,
        priority: true,
        requirementLinks: {
          include: {
            testCase: {
              select: {
                id: true,
                title: true,
                externalId: true,
                priority: true,
              },
            },
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const allTestCases = await this.prisma.testCase.findMany({
      where: { projectId },
      select: {
        id: true,
        title: true,
        externalId: true,
        priority: true,
        suiteId: true,
      },
    });

    const linkedTestCaseIds = new Set<string>();

    const matrix = tasks.map((task) => {
      const testCases = task.requirementLinks.map((link) => {
        linkedTestCaseIds.add(link.testCase.id);
        return link.testCase;
      });

      return {
        id: task.id,
        title: task.title,
        taskType: task.taskType,
        status: task.status,
        priority: task.priority,
        testCases,
        covered: testCases.length > 0,
      };
    });

    const uncoveredTestCases = allTestCases.filter(
      (tc) => !linkedTestCaseIds.has(tc.id),
    );

    const totalTasks = tasks.length;
    const coveredTasks = tasks.filter(
      (t) => t.requirementLinks.length > 0,
    ).length;
    const uncoveredTasks = totalTasks - coveredTasks;

    return {
      matrix,
      uncoveredTestCases,
      stats: {
        totalTasks,
        coveredTasks,
        uncoveredTasks,
        coveragePercent:
          totalTasks > 0 ? Math.round((coveredTasks / totalTasks) * 100) : 0,
        totalTestCases: allTestCases.length,
        linkedTestCases: linkedTestCaseIds.size,
        unlinkedTestCases: uncoveredTestCases.length,
      },
    };
  }

  async getTestCasesForTask(user: User, projectId: string, taskId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    await this.getTaskInProject(projectId, taskId);

    const links = await this.prisma.requirementLink.findMany({
      where: {
        projectId,
        taskId,
      },
      include: {
        testCase: {
          select: {
            id: true,
            title: true,
            externalId: true,
            priority: true,
            steps: {
              select: {
                id: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return links.map((link) => ({
      ...link.testCase,
      linkId: link.id,
      linkType: link.linkType,
      createdAt: link.createdAt,
    }));
  }

  async getTasksForTestCase(user: User, projectId: string, testCaseId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    await this.getTestCaseInProject(projectId, testCaseId);

    const links = await this.prisma.requirementLink.findMany({
      where: {
        projectId,
        testCaseId,
      },
      include: {
        task: {
          select: {
            id: true,
            title: true,
            taskType: true,
            status: true,
            priority: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return links.map((link) => ({
      ...link.task,
      linkId: link.id,
      linkType: link.linkType,
      createdAt: link.createdAt,
    }));
  }
}
