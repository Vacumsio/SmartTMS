import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
  IsInt,
  Min,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TestResultStatus } from '@prisma/client';

export class CiInboundResultDto {
  @IsString()
  @IsNotEmpty()
  external_test_id: string;

  @IsEnum(TestResultStatus)
  status: TestResultStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  duration_ms?: number;

  @IsOptional()
  @IsString()
  error_message?: string;

  @IsOptional()
  @IsDateString()
  executed_at?: string;
}

export class CiInboundDto {
  @IsString()
  @IsNotEmpty()
  source: string;

  @IsString()
  @IsNotEmpty()
  pipeline_id: string;

  @IsString()
  @IsNotEmpty()
  job_id: string;

  @IsOptional()
  @IsDateString()
  started_at?: string;

  @IsOptional()
  @IsDateString()
  finished_at?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CiInboundResultDto)
  results: CiInboundResultDto[];
}
