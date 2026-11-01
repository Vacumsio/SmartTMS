import { IsString, IsNotEmpty, IsEnum } from 'class-validator';
import type { ProjectRole } from '../project-role.enum';

export class AddProjectMemberDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsEnum(['viewer', 'member', 'owner'] as ProjectRole[])
  role: ProjectRole;
}

export class UpdateProjectMemberDto {
  @IsEnum(['viewer', 'member', 'owner'] as ProjectRole[])
  role: ProjectRole;
}
