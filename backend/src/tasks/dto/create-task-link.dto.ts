import { IsEnum, IsUUID } from 'class-validator';
import { TaskLinkType } from '@prisma/client';

export class CreateTaskLinkDto {
  @IsUUID()
  targetTaskId: string;

  @IsEnum(TaskLinkType)
  type: TaskLinkType;
}
