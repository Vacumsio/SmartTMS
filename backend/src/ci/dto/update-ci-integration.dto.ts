import {
  IsString,
  IsOptional,
  IsUrl,
  IsBoolean,
  MaxLength,
} from 'class-validator';

export class UpdateCiIntegrationDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsUrl()
  baseUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  pipelineReference?: string;

  // Если токен передан, он обновляется. Если не передан, остаётся старым.
  @IsOptional()
  @IsString()
  token?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
