import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { hashToken } from '../common/utils/hash.util';
import { CreateApiTokenDto } from './dto/create-api-token.dto';
import type { User } from '@prisma/client';
import { generatePlaintextToken } from '../common/utils/token.util';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  private generatePlaintextToken(): string {
    return generatePlaintextToken('st');
  }

  async createToken(user: User, dto: CreateApiTokenDto) {
    const plaintext = this.generatePlaintextToken();
    const secret = this.config.get<string>('TOKEN_HASH_SECRET');
    const tokenHash = hashToken(plaintext, secret!);

    const token = await this.prisma.apiToken.create({
      data: {
        userId: user.id,
        name: dto.name,
        tokenHash,
      },
    });

    // ВАЖНО: plaintext возвращается ТОЛЬКО здесь и больше никогда
    return {
      id: token.id,
      name: token.name,
      token: plaintext,
      createdAt: token.createdAt,
    };
  }

  async listTokens(user: User) {
    return this.prisma.apiToken.findMany({
      where: { userId: user.id, revokedAt: null },
      select: {
        id: true,
        name: true,
        lastUsedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeToken(user: User, tokenId: string) {
    const token = await this.prisma.apiToken.findFirst({
      where: { id: tokenId, userId: user.id },
    });

    if (!token) {
      throw new NotFoundException('Token not found or does not belong to user');
    }

    await this.prisma.apiToken.delete({ where: { id: tokenId } });

    return { success: true, id: tokenId };
  }
}
