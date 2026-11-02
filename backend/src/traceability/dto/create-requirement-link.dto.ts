import { IsUUID, IsOptional, IsEnum } from 'class-validator';
import { RequirementLinkType } from '@prisma/client';

export class CreateRequirementLinkDto {
  @IsUUID()
  taskId: string;

  @IsUUID()
  testCaseId: string;

  @IsOptional()
  @IsEnum(RequirementLinkType)
  linkType?: RequirementLinkType;
}
