import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  IsOptional,
} from 'class-validator';

// Avant validation : « Pathfinder  » ne doit pas contourner l'unicité du nom
export const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateGameSystemDto {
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

  @ApiPropertyOptional({
    example: ['Fantasy', 'Médiéval'],
    description: 'Noms des tags, créés s’ils n’existent pas encore',
  })
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(50, { each: true })
  @IsOptional()
  tags?: string[];
}
