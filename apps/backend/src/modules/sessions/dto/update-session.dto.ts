import { ApiPropertyOptional } from '@nestjs/swagger';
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

// Champs obligatoires en base : absents = inchangés, mais null est refusé
const isProvided = (_: object, value: unknown) => value !== undefined;

// L'annulation passe par POST /sessions/:id/cancel ; COMPLETED n'est pas posé à la main
export const UPDATABLE_STATUSES = [
  SessionStatus.DRAFT,
  SessionStatus.PUBLISHED,
];

// La campagne et le MJ ne sont pas modifiables : ce serait une autre séance
export class UpdateSessionDto {
  @ApiPropertyOptional({ example: 'Le château de Ravenloft', minLength: 2 })
  @ValidateIf(isProvided)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  title?: string;

  @ApiPropertyOptional({ example: 'Horreur gothique', nullable: true })
  @IsString()
  @IsOptional()
  theme?: string | null;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  @ValidateIf(isProvided)
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  startsAt?: Date;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  @ValidateIf(isProvided)
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  endsAt?: Date;

  @ApiPropertyOptional({ example: 5, nullable: true })
  @IsInt()
  @IsPositive()
  @IsOptional()
  maxPlayers?: number | null;

  @ApiPropertyOptional({
    enum: UPDATABLE_STATUSES,
    description: 'DRAFT → PUBLISHED uniquement',
  })
  @ValidateIf(isProvided)
  @IsIn(UPDATABLE_STATUSES)
  status?: SessionStatus;

  @ApiPropertyOptional({ nullable: true })
  @IsString()
  @IsOptional()
  locationNote?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf(isProvided)
  @IsUUID()
  locationId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'One-shot uniquement : une séance de campagne garde celui de la campagne',
  })
  @ValidateIf(isProvided)
  @IsUUID()
  gameSystemId?: string;
}
