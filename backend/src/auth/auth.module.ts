import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController, ApiTokensController } from './auth.controller';
import { AuthService } from './auth.service';
import { ApiTokenGuard } from '../common/guards/api-token.guard';

@Module({
  controllers: [AuthController, ApiTokensController],
  providers: [
    AuthService,
    {
      provide: APP_GUARD,
      useClass: ApiTokenGuard,
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
