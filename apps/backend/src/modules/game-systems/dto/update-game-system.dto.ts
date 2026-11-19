import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { CreateGameSystemDto, trimString } from './create-game-system.dto';
import { IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';

// Les tags ne se modifient pas (pas de besoin côté front pour l'instant)
export class UpdateGameSystemDto extends PartialType(
  OmitType(CreateGameSystemDto, ['tags'] as const),
) {
  @ApiProperty({ example: 'Donjons & Dragons 5e', minLength: 2 })
  @Transform(trimString)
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
