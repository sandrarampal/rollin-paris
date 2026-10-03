import { ApiPropertyOptional } from '@nestjs/swagger';
import { CampaignStatus, ExperienceLevel } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MinLength,
} from 'class-validator';

export class UpdateCampaignDto {
  @ApiPropertyOptional({ example: 'La Malédiction de Strahd', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    example: 'Une campagne gothique au cœur de la Barovie.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: CampaignStatus, example: CampaignStatus.OPEN })
  @IsEnum(CampaignStatus)
  @IsNotEmpty()
  @IsOptional()
  status?: CampaignStatus;

  @ApiPropertyOptional({ example: 5 })
  @IsNumber()
  @IsOptional()
  maxPlayers?: number;

  @ApiPropertyOptional({
    example: 240,
    description: "Durée moyenne d'une séance, en minutes",
  })
  @IsNumber()
  @IsOptional()
  @IsPositive()
  averageSessionDuration?: number;

  @ApiPropertyOptional({
    enum: ExperienceLevel,
    example: ExperienceLevel.BEGINNER,
  })
  @IsEnum(ExperienceLevel)
  @IsOptional()
  experienceLevel?: ExperienceLevel;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @IsString()
  @IsOptional()
  gameMasterId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  gameSystemId?: string;
}
