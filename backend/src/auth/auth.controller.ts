import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { CreateApiTokenDto } from './dto/create-api-token.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { User } from '@prisma/client';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  getMe(@CurrentUser() user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }
}

@Controller('api-tokens')
export class ApiTokensController {
  constructor(private readonly authService: AuthService) {}

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateApiTokenDto) {
    return this.authService.createToken(user, dto);
  }

  @Get()
  list(@CurrentUser() user: User) {
    return this.authService.listTokens(user);
  }

  @Delete(':id')
  revoke(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.authService.revokeToken(user, id);
  }
}
