import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateGameSystemDto } from './create-game-system.dto';
import { IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';

export class UpdateGameSystemDto extends PartialType(CreateGameSystemDto) {
  @ApiProperty({ example: 'Donjons & Dragons 5e', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({
    example: 'Le jeu de rôle médiéval-fantastique de référence.',
  })
  @IsString()
  @IsOptional()
  description?: string;
}
