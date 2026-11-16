import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SessionStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MinLength,
  ValidateIf,
} from 'class-validator';

// À la création, une séance est un brouillon ou directement publiée.
const CREATABLE_STATUSES = [SessionStatus.DRAFT, SessionStatus.PUBLISHED];

export class CreateSessionDto {
  @ApiProperty({ example: 'Le château de Ravenloft', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  title: string;

  @ApiPropertyOptional({ example: 'Horreur gothique' })
  @IsString()
  @IsOptional()
  theme?: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-21T18:00:00.000Z',
  })
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  startsAt: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-21T22:00:00.000Z',
  })
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  endsAt: Date;

  @ApiPropertyOptional({ example: 5 })
  @IsInt()
  @IsPositive()
  @IsOptional()
  maxPlayers?: number;

  @ApiPropertyOptional({
    enum: CREATABLE_STATUSES,
    default: SessionStatus.DRAFT,
  })
  @IsIn(CREATABLE_STATUSES)
  @IsOptional()
  status?: SessionStatus;

  @ApiPropertyOptional({ example: 'Table du fond, sonnez à l’interphone' })
  @IsString()
  @IsOptional()
  locationNote?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  locationId: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Séance d’une campagne dont on est le MJ (sinon one-shot)',
  })
  @IsUUID()
  @IsOptional()
  campaignId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Obligatoire pour un one-shot ; pour une campagne, celui de la campagne par défaut',
  })
  @ValidateIf((dto: CreateSessionDto) => !dto.campaignId || !!dto.gameSystemId)
  @IsUUID()
  gameSystemId?: string;
}
