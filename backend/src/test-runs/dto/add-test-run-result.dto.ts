import {
  IsString,
  IsOptional,
  IsUUID,
  IsEnum,
  IsInt,
  Min,
  IsDateString,
} from 'class-validator';
import { TestResultStatus } from '@prisma/client';

export class AddTestRunResultDto {
  @IsUUID()
  testCaseId: string;

  @IsEnum(TestResultStatus)
  status: TestResultStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationMs?: number;

  @IsOptional()
  @IsString()
  errorMessage?: string;

  @IsOptional()
  @IsString()
  externalTestId?: string;

  @IsOptional()
  @IsDateString()
  executedAt?: string;
}
