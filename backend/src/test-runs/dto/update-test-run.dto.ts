import { IsString, IsOptional, IsEnum, IsDateString } from 'class-validator';
import { TestRunStatus } from '@prisma/client';

export class UpdateTestRunDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(TestRunStatus)
  status?: TestRunStatus;

  @IsOptional()
  @IsDateString()
  startedAt?: string;

  @IsOptional()
  @IsDateString()
  finishedAt?: string;
}
