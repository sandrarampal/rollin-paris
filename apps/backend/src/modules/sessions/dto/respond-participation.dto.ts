import { ApiProperty } from '@nestjs/swagger';
import { ParticipationStatus } from '@prisma/client';
import { IsIn } from 'class-validator';

// Un joueur confirme ou décline ; PENDING, CANCELLED et REMOVED sont posés par
// le système (invitation, déplacement, annulation de la séance, retrait par le MJ)
const RESPONSES = [ParticipationStatus.CONFIRMED, ParticipationStatus.DECLINED];

export class RespondParticipationDto {
  @ApiProperty({ enum: RESPONSES, example: ParticipationStatus.CONFIRMED })
  @IsIn(RESPONSES)
  status: ParticipationStatus;
}
