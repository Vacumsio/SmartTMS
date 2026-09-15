import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TestRunSource, TestRunStatus } from '@prisma/client';
import { TestRunItemDto } from './test-run-item.dto';

export class CreateTestRunDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsEnum(TestRunSource)
  source?: TestRunSource;

  @IsOptional()
  @IsEnum(TestRunStatus)
  status?: TestRunStatus;

  @IsOptional()
  @IsString()
  pipelineId?: string;

  @IsOptional()
  @IsString()
  ciJobId?: string;

  @IsOptional()
  @IsDateString()
  startedAt?: string;

  @IsOptional()
  @IsDateString()
  finishedAt?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TestRunItemDto)
  items?: TestRunItemDto[];
}
