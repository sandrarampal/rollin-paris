import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';

export class CreateGameSystemDto {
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
