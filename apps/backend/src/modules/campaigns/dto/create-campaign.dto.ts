import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
} from 'class-validator';

export class CreateCampaignDto {
  @ApiProperty({ example: 'La Malédiction de Strahd', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({
    example: 'Une campagne gothique au cœur de la Barovie.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ enum: CampaignStatus, example: CampaignStatus.OPEN })
  @IsEnum(CampaignStatus)
  @IsNotEmpty()
  status: CampaignStatus;

  @ApiPropertyOptional({ example: 5 })
  @IsInt()
  @IsPositive()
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

  @ApiProperty({
    format: 'uuid',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @IsString()
  @IsNotEmpty()
  gameSystemId: string;
}
