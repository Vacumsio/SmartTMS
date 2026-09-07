import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  @Matches(/^[A-Za-z0-9-]+$/, {
    message: 'key can contain only letters, numbers, and dashes',
  })
  key?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
