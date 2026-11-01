import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { EncryptionService } from '../common/encryption/encryption.service';
import { CreateCiIntegrationDto } from './dto/create-ci-integration.dto';
import { UpdateCiIntegrationDto } from './dto/update-ci-integration.dto';
import type { User } from '@prisma/client';

@Injectable()
export class CiOutboundService {
  private readonly logger = new Logger(CiOutboundService.name);
  private readonly REQUEST_TIMEOUT_MS = 3000;

  constructor(
    private prisma: PrismaService,
    private projectsService: ProjectsService,
    private encryption: EncryptionService,
  ) {}

  async create(user: User, projectId: string, dto: CreateCiIntegrationDto) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const tokenEncrypted = this.encryption.encrypt(dto.token);

    const integration = await this.prisma.ciIntegration.create({
      data: {
        projectId,
        name: dto.name,
        provider: dto.provider ?? 'generic',
        baseUrl: dto.baseUrl,
        pipelineReference: dto.pipelineReference,
        tokenEncrypted,
        enabled: dto.enabled ?? true,
      },
    });

    const { tokenEncrypted: _, ...result } = integration;
    return { ...result, hasToken: true };
  }

  async findAll(user: User, projectId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const integrations = await this.prisma.ciIntegration.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });

    return integrations.map(({ tokenEncrypted, ...integration }) => ({
      ...integration,
      hasToken: true,
    }));
  }

  async findOne(user: User, projectId: string, integrationId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'viewer',
    );

    const integration = await this.prisma.ciIntegration.findFirst({
      where: { id: integrationId, projectId },
    });

    if (!integration) {
      throw new NotFoundException('CI integration not found');
    }

    const { tokenEncrypted, ...result } = integration;
    return { ...result, hasToken: true };
  }

  async update(
    user: User,
    projectId: string,
    integrationId: string,
    dto: UpdateCiIntegrationDto,
  ) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, integrationId);

    const data: any = {
      name: dto.name,
      provider: dto.provider, // <-- ДОБАВЬ ЭТУ СТРОКУ
      baseUrl: dto.baseUrl,
      pipelineReference: dto.pipelineReference,
      enabled: dto.enabled,
    };

    if (dto.token) {
      data.tokenEncrypted = this.encryption.encrypt(dto.token);
    }

    const updated = await this.prisma.ciIntegration.update({
      where: { id: integrationId },
      data,
    });

    const { tokenEncrypted, ...result } = updated;
    return { ...result, hasToken: true };
  }

  async remove(user: User, projectId: string, integrationId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    await this.findOne(user, projectId, integrationId);

    await this.prisma.ciIntegration.delete({ where: { id: integrationId } });

    return { success: true };
  }

  async trigger(user: User, projectId: string, integrationId: string) {
    await this.projectsService.validateProjectRole(
      user.id,
      projectId,
      'member',
    );

    const integration = await this.prisma.ciIntegration.findFirst({
      where: { id: integrationId, projectId },
    });

    if (!integration) {
      throw new NotFoundException('CI integration not found');
    }

    if (!integration.enabled) {
      throw new BadRequestException('CI integration is disabled');
    }

    let token: string;
    try {
      token = this.encryption.decrypt(integration.tokenEncrypted);
    } catch (error) {
      this.logger.error('Failed to decrypt CI integration token', error);
      throw new BadRequestException('Failed to decrypt stored token');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      this.REQUEST_TIMEOUT_MS,
    );

    try {
      this.logger.log(
        `Triggering CI integration: ${integration.name} (${integration.baseUrl})`,
      );

      // Формируем тело запроса в зависимости от провайдера
      let body: any;
      let headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (integration.provider === 'github') {
        // GitHub Actions ожидает { "ref": "branch" }
        body = {
          ref: integration.pipelineReference || 'main',
        };
        headers['Authorization'] = `Bearer ${token}`;
        headers['Accept'] = 'application/vnd.github+json';
        headers['X-GitHub-Api-Version'] = '2022-11-28';
      } else {
        // Generic provider
        body = {
          project_key: projectId,
          pipeline_reference: integration.pipelineReference,
          triggered_by: user.email,
          triggered_at: new Date().toISOString(),
        };
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(integration.baseUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = await response.text().catch(() => 'No error body');
        this.logger.warn(
          `External CI returned ${response.status}: ${errorBody}`,
        );
        throw new BadRequestException(
          `External CI returned status ${response.status}`,
        );
      }

      const responseBody = await response.json().catch(() => ({}));

      return {
        success: true,
        status: response.status,
        response: responseBody,
      };
    } catch (error: any) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new BadRequestException('External CI request timed out');
      }

      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error('Failed to trigger external CI', error);
      throw new BadRequestException('Failed to trigger external CI');
    }
  }
}
