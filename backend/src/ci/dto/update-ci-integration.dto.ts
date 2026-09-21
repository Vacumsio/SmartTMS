import { IsString, IsOptional, IsBoolean, MaxLength } from 'class-validator';

export class UpdateCiIntegrationDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsString()
  provider?: string; // <-- ДОЛЖНО БЫТЬ

  @IsOptional()
  @IsString()
  baseUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  pipelineReference?: string;

  @IsOptional()
  @IsString()
  token?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
