import { IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';

export class CreateGameSystemDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;
}
