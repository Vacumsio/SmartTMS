import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../common/prisma/prisma.service';
import { hashToken } from '../common/utils/hash.util';
import { generatePlaintextToken } from '../common/utils/token.util';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import type { User } from '@prisma/client';
import { ProjectRole, hasMinRole } from './project-role.enum';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditEntityType, AuditAction } from '@prisma/client';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async generateUniqueProjectKey(): Promise<string> {
    for (;;) {
      const key = randomBytes(4).toString('hex').toUpperCase();
      const existing = await this.prisma.project.findUnique({ where: { key } });
      if (!existing) {
        return key;
      }
    }
  }

  async validateProjectRole(
    userId: string,
    projectId: string,
    minRole: ProjectRole = 'viewer',
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const member = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });

    if (!member) {
      throw new ForbiddenException('You do not have access to this project');
    }

    if (!hasMinRole(member.role as ProjectRole, minRole)) {
      throw new ForbiddenException(
        `Insufficient permissions. Required role: ${minRole}, your role: ${member.role}`,
      );
    }

    return project;
  }

  // Оставляем для обратной совместимости
  async validateProjectMembership(
    userId: string,
    projectId: string,
    requiredRole?: string,
  ) {
    if (requiredRole) {
      return this.validateProjectRole(
        userId,
        projectId,
        requiredRole as ProjectRole,
      );
    }
    return this.validateProjectRole(userId, projectId, 'viewer');
  }

  async create(user: User, dto: CreateProjectDto) {
    let key = dto.key?.toUpperCase();

    if (key) {
      const existing = await this.prisma.project.findUnique({ where: { key } });
      if (existing) {
        throw new ConflictException('Project key already exists');
      }
    } else {
      key = await this.generateUniqueProjectKey();
    }

    const inboundToken = generatePlaintextToken('ci');
    const secret = this.config.get<string>('TOKEN_HASH_SECRET');
    const inboundTokenHash = hashToken(inboundToken, secret!);

    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        key,
        description: dto.description,
        inboundTokenHash,
        createdById: user.id,
        members: {
          create: {
            userId: user.id,
            role: 'owner',
          },
        },
      },
    });

    const { inboundTokenHash: _, ...result } = project;

    await this.auditLogsService.log({
      projectId: project.id,
      userId: user.id,
      entityType: AuditEntityType.PROJECT,
      entityId: project.id,
      action: AuditAction.CREATE,
      changes: null,
    });

    return {
      ...result,
      inboundToken,
    };
  }

  async getProjectsForUser(userId: string) {
    const projects = await this.prisma.project.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return projects.map(({ inboundTokenHash, ...project }) => project);
  }

  async findOne(user: User, projectId: string) {
    const project = await this.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );
    const { inboundTokenHash, ...result } = project;
    return result;
  }

  async update(user: User, projectId: string, dto: UpdateProjectDto) {
    await this.validateProjectRole(user.id, projectId, 'member');

    const existing = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!existing) {
      throw new NotFoundException('Project not found');
    }

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        name: dto.name,
        description: dto.description,
      },
    });

    const { inboundTokenHash: _inboundTokenHash, ...result } = updated;

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (existing.name !== result.name) {
      changes.name = { old: existing.name, new: result.name };
    }

    if (existing.description !== result.description) {
      changes.description = {
        old: existing.description,
        new: result.description,
      };
    }

    if (Object.keys(changes).length > 0) {
      await this.auditLogsService.log({
        projectId,
        userId: user.id,
        entityType: AuditEntityType.PROJECT,
        entityId: projectId,
        action: AuditAction.UPDATE,
        changes,
      });
    }

    return result;
  }

  async remove(user: User, projectId: string) {
    await this.validateProjectRole(user.id, projectId, 'owner');

    const existing = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!existing) {
      throw new NotFoundException('Project not found');
    }

    await this.prisma.project.delete({ where: { id: projectId } });

    await this.auditLogsService.log({
      projectId,
      userId: user.id,
      entityType: AuditEntityType.PROJECT,
      entityId: projectId,
      action: AuditAction.DELETE,
      changes: {
        name: { old: existing.name, new: null },
      },
    });

    return { success: true };
  }
}
