import { PartialType } from '@nestjs/swagger';
import { CreateGameSystemDto } from './create-game-system.dto';
import { IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';

export class UpdateGameSystemDto extends PartialType(CreateGameSystemDto) {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;
}
