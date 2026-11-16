import { ApiProperty } from '@nestjs/swagger';
import { ParticipationStatus } from '@prisma/client';
import { IsIn } from 'class-validator';

// Un joueur confirme ou décline ; PENDING et CANCELLED sont posés par le système
// (invitation, déplacement ou annulation de la séance)
const RESPONSES = [ParticipationStatus.CONFIRMED, ParticipationStatus.DECLINED];

export class RespondParticipationDto {
  @ApiProperty({ enum: RESPONSES, example: ParticipationStatus.CONFIRMED })
  @IsIn(RESPONSES)
  status: ParticipationStatus;
}
