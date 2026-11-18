import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  MinLength,
  IsOptional,
  IsNumber,
  IsUUID,
} from 'class-validator';
import { IsStatsRecord } from '../validator/is-stats-record.validator';

export class CreateCharacterDto {
  @ApiProperty({ example: 'Onyx Brasswick', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({ example: 'wizard' })
  @IsString()
  @IsOptional()
  class?: string;

  @ApiPropertyOptional({ example: 'gnome' })
  @IsString()
  @IsOptional()
  race?: string;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @IsOptional()
  level?: number;

  @ApiPropertyOptional({
    example: 'Onyx part de sa ville pour rejoindre une école de magie',
  })
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: {
      force: 8,
      dextérité: 14,
      constitution: 12,
      intelligence: 17,
      sagesse: 10,
      charisme: 11,
    },
  })
  @IsOptional()
  @IsStatsRecord()
  stats?: Record<string, number>;

  @ApiProperty({
    format: 'uuid',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @IsUUID()
  @IsNotEmpty()
  campaignId: string;
}
