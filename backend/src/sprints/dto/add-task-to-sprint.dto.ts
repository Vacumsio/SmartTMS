import { IsUUID } from 'class-validator';

export class AddTaskToSprintDto {
  @IsUUID()
  sprintId: string;
}
