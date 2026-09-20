import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUrl,
  IsBoolean,
  MaxLength,
} from 'class-validator';

export class CreateCiIntegrationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsString()
  provider?: string;

  @IsUrl()
  baseUrl: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  pipelineReference?: string;

  @IsString()
  @IsNotEmpty()
  token: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
