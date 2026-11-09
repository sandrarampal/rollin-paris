import { ApiProperty } from '@nestjs/swagger';
import { ApplicationStatus } from '@prisma/client';
import { IsIn } from 'class-validator';

// PENDING est le statut initial : le MJ ne peut que trancher
const decisions = [ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED];

export type ApplicationDecision = (typeof decisions)[number];

export class UpdateCampaignApplicationStatusDto {
  @ApiProperty({ enum: decisions, example: ApplicationStatus.ACCEPTED })
  @IsIn(decisions)
  status: ApplicationDecision;
}
