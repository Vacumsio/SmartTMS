import {
  IsInt,
  Min,
  Max,
  IsOptional,
  IsString,
  MaxLength,
  IsDateString,
} from 'class-validator';

export class UpdateTimeEntryDto {
  @IsOptional()
  @IsInt()
  @Min(1, { message: 'Duration must be at least 1 minute' })
  @Max(24 * 60, { message: 'Duration cannot exceed 24 hours' })
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsDateString()
  loggedAt?: string;
}
