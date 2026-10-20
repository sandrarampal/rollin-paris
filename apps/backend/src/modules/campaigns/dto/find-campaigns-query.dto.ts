import { ApiPropertyOptional } from '@nestjs/swagger';
import { CampaignStatus, ExperienceLevel } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class FindCampaignsQueryDto {
  @ApiPropertyOptional({
    example: 'strahd',
    description: 'Recherche partielle (insensible à la casse) sur le nom',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @IsUUID()
  @IsOptional()
  gameSystemId?: string;

  @ApiPropertyOptional({
    example: 'donjons',
    description:
      'Recherche partielle (insensible à la casse) sur le nom du système de jeu',
  })
  @IsString()
  @IsOptional()
  gameSystemName?: string;

  @ApiPropertyOptional({
    enum: ExperienceLevel,
    example: ExperienceLevel.BEGINNER,
    description: 'Inclut aussi les campagnes ouvertes à tous les niveaux',
  })
  @IsEnum(ExperienceLevel)
  @IsOptional()
  experienceLevel?: ExperienceLevel;

  @ApiPropertyOptional({
    enum: CampaignStatus,
    example: CampaignStatus.OPEN,
  })
  @IsEnum(CampaignStatus)
  @IsOptional()
  status?: CampaignStatus;
}
