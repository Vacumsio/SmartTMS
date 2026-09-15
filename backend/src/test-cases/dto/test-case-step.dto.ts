import { IsString, IsNotEmpty, IsOptional, IsInt, Min } from 'class-validator';

export class TestCaseStepDto {
  @IsInt()
  @Min(1)
  stepNumber: number;

  @IsString()
  @IsNotEmpty()
  action: string;

  @IsString()
  @IsNotEmpty()
  expectedResult: string;

  @IsOptional()
  @IsString()
  testData?: string;
}
