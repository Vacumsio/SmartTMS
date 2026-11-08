import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTestSuiteDto } from './dto/create-test-suite.dto';
import { UpdateTestSuiteDto } from './dto/update-test-suite.dto';
import type { User, TestSuite } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditEntityType, AuditAction } from '@prisma/client';

export interface SuiteTreeNode extends TestSuite {
  children: SuiteTreeNode[];
}

@Injectable()
export class TestSuitesService {
  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private buildTree(suites: TestSuite[]): SuiteTreeNode[] {
    const map = new Map<string, SuiteTreeNode>();
    const roots: SuiteTreeNode[] = [];

    for (const suite of suites) {
      map.set(suite.id, { ...suite, children: [] });
    }

    for (const suite of suites) {
      const node = map.get(suite.id)!;

      if (suite.parentId && map.has(suite.parentId)) {
        map.get(suite.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }

  private async checkCircularDependency(
    suiteId: string,
    newParentId: string | null,
  ): Promise<void> {
    if (!newParentId) return;

    let currentId: string | null = newParentId;
    while (currentId) {
      if (currentId === suiteId) {
        throw new ConflictException(
          'Cannot move suite under its own descendant',
        );
      }
      const parent = await this.prisma.testSuite.findUnique({
        where: { id: currentId },
      });
      if (!parent) break;
      currentId = parent.parentId;
    }
  }

  async create(user: User, projectId: string, dto: CreateTestSuiteDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    if (dto.parentId) {
      const parent = await this.prisma.testSuite.findFirst({
        where: { id: dto.parentId, projectId },
      });
      if (!parent) {
        throw new NotFoundException('Parent suite not found in this project');
      }
    }

    const suite = await this.prisma.testSuite.create({
      data: {
        projectId,
        parentId: dto.parentId,
        name: dto.name,
        description: dto.description,
        sortOrder: dto.sortOrder ?? 0,
      },
    });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.TEST_SUITE,
      entityId: suite.id,
      action: AuditAction.CREATE,
      changes: null,
    });

    return suite;
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const suites = await this.prisma.testSuite.findMany({
      where: { projectId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return this.buildTree(suites);
  }

  async findOne(user: User, projectId: string, suiteId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const suite = await this.prisma.testSuite.findFirst({
      where: { id: suiteId, projectId },
    });

    if (!suite) {
      throw new NotFoundException('Test suite not found');
    }

    return suite;
  }

  async update(
    user: User,
    projectId: string,
    suiteId: string,
    dto: UpdateTestSuiteDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, suiteId);

    if (dto.parentId !== undefined) {
      await this.checkCircularDependency(suiteId, dto.parentId);

      if (dto.parentId) {
        const parent = await this.prisma.testSuite.findFirst({
          where: { id: dto.parentId, projectId },
        });
        if (!parent) {
          throw new NotFoundException('Parent suite not found in this project');
        }
      }
    }

    return this.prisma.testSuite.update({
      where: { id: suiteId },
      data: {
        name: dto.name,
        description: dto.description,
        parentId: dto.parentId,
        sortOrder: dto.sortOrder,
      },
    });
  }

  async remove(user: User, projectId: string, suiteId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const existing = await this.findOne(user, projectId, suiteId);

    await this.prisma.testSuite.delete({ where: { id: suiteId } });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.TEST_SUITE,
      entityId: suiteId,
      action: AuditAction.DELETE,
      changes: {
        name: { old: existing.name, new: null },
      },
    });

    return { success: true };
  }
}
