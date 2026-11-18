import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { ParticipationStatus } from '@prisma/client';
import { IsIn, IsOptional } from 'class-validator';
import { ACTIVE_STATUSES } from '../session-view';
import { FindSessionsQueryDto } from './find-sessions-query.dto';

// `participating` est toujours forcé à true par l'endpoint : il n'est pas exposé
export class FindMySessionsQueryDto extends OmitType(FindSessionsQueryDto, [
  'participating',
  'participationStatus',
] as const) {
  // L'endpoint ne garde que les participations actives : un autre statut ne renverrait rien
  @ApiPropertyOptional({
    enum: ACTIVE_STATUSES,
    description:
      'Uniquement les séances où la participation de l’utilisateur connecté a ce statut (ex. PENDING : invitations à traiter)',
  })
  @IsIn(ACTIVE_STATUSES)
  @IsOptional()
  participationStatus?: ParticipationStatus;
}
