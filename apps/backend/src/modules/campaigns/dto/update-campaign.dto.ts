import { ApiPropertyOptional } from '@nestjs/swagger';
import { CampaignStatus, ExperienceLevel } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

// Champs obligatoires en base : absents = inchangés, mais null est refusé
const isProvided = (_: object, value: unknown) => value !== undefined;

// Le MJ n'est pas modifiable ici : un transfert de campagne serait une fonctionnalité dédiée
export class UpdateCampaignDto {
  @ApiPropertyOptional({ example: 'La Malédiction de Strahd', minLength: 2 })
  @ValidateIf(isProvided)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name?: string;

  @ApiPropertyOptional({
    example: 'Une campagne gothique au cœur de la Barovie.',
    nullable: true,
  })
  @IsString()
  @IsOptional()
  description?: string | null;

  @ApiPropertyOptional({ enum: CampaignStatus, example: CampaignStatus.OPEN })
  @ValidateIf(isProvided)
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;

  @ApiPropertyOptional({ example: 5, nullable: true })
  @IsInt()
  @IsPositive()
  @IsOptional()
  maxPlayers?: number | null;

  @ApiPropertyOptional({
    example: 240,
    description: "Durée moyenne d'une séance, en minutes",
    nullable: true,
  })
  @IsNumber()
  @IsOptional()
  @IsPositive()
  averageSessionDuration?: number | null;

  @ApiPropertyOptional({
    enum: ExperienceLevel,
    example: ExperienceLevel.BEGINNER,
    nullable: true,
  })
  @IsEnum(ExperienceLevel)
  @IsOptional()
  experienceLevel?: ExperienceLevel | null;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ValidateIf(isProvided)
  @IsString()
  @IsNotEmpty()
  gameSystemId?: string;
}
