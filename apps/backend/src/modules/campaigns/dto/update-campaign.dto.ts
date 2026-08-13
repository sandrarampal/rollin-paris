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
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(CampaignStatus)
  @IsNotEmpty()
  @IsOptional()
  status?: CampaignStatus;

  @IsNumber()
  @IsOptional()
  maxPlayers?: number;

  @IsNumber()
  @IsOptional()
  @IsPositive()
  averageSessionDuration?: number;

  @IsEnum(ExperienceLevel)
  @IsOptional()
  experienceLevel?: ExperienceLevel;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  gameMasterId?: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  gameSystemId?: string;
}
