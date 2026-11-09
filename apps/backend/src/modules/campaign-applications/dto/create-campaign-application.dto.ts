import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

const MESSAGE_MAX_LENGTH = 2000;

export class CreateCampaignApplicationDto {
  @ApiPropertyOptional({
    example: "J'ai déjà joué à D&D 5e, j'aimerais rejoindre la table !",
    maxLength: MESSAGE_MAX_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(MESSAGE_MAX_LENGTH)
  message?: string;
}
