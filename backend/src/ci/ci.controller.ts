import { Controller, Post, Body, Param, Headers } from '@nestjs/common';
import { CiService } from './ci.service';
import { CiInboundDto } from './dto/ci-inbound.dto';
import { Public } from '../common/decorators/public.decorator';

@Controller('ci/inbound')
export class CiController {
  constructor(private readonly ciService: CiService) {}

  @Post(':projectKey/results')
  @Public()
  async handleInbound(
    @Param('projectKey') projectKey: string,
    @Headers('x-ci-token') token: string,
    @Body() dto: CiInboundDto,
  ) {
    return this.ciService.handleInbound(projectKey, token, dto);
  }
}
