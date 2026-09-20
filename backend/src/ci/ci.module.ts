import { Module } from '@nestjs/common';
import { CiController } from './ci.controller';
import { CiService } from './ci.service';
import { CiOutboundController } from './ci-outbound.controller';
import { CiOutboundService } from './ci-outbound.service';
import { ProjectsModule } from '../projects/projects.module';

@Module({
  imports: [ProjectsModule],
  controllers: [CiController, CiOutboundController],
  providers: [CiService, CiOutboundService],
})
export class CiModule {}
