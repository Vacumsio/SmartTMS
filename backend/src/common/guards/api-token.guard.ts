import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { PrismaService } from '../../common/prisma/prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { hashToken } from '../utils/hash.util';
import { RequestWithUser } from '../interfaces/request-with-user.interface';

@Injectable()
export class ApiTokenGuard implements CanActivate {
  private readonly logger = new Logger(ApiTokenGuard.name);

  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Проверяем, является ли эндпоинт публичным
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // 2. Извлекаем токен из заголовка
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing or invalid Authorization header. Use: Bearer <token>',
      );
    }

    const token = authHeader.substring(7);
    const secret = this.config.get<string>('TOKEN_HASH_SECRET');

    if (!secret) {
      this.logger.error('TOKEN_HASH_SECRET is not configured in environment');
      throw new UnauthorizedException('Server configuration error');
    }

    // 3. Хешируем и ищем в БД
    const tokenHash = hashToken(token, secret);

    const apiToken = await this.prisma.apiToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!apiToken) {
      throw new UnauthorizedException('Invalid token');
    }

    if (apiToken.revokedAt) {
      throw new UnauthorizedException('Token has been revoked');
    }

    if (!apiToken.user.isActive) {
      throw new UnauthorizedException('User account is disabled');
    }

    // 4. Обновляем last_used_at (fire-and-forget, чтобы не блокировать response)
    this.prisma.apiToken
      .update({
        where: { id: apiToken.id },
        data: { lastUsedAt: new Date() },
      })
      .catch((err) =>
        this.logger.warn(`Failed to update token last_used_at: ${err.message}`),
      );

    // 5. Прикрепляем пользователя к запросу
    (request as RequestWithUser).user = apiToken.user;

    return true;
  }
}
