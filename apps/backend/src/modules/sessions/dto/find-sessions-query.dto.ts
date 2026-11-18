import { ApiPropertyOptional } from '@nestjs/swagger';
import { ParticipationStatus, SessionStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

// Les query params arrivent en chaîne : "true" / "false" -> booléen
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class FindSessionsQueryDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description:
      'Séances qui se terminent après cette date (ISO 8601). Par défaut : maintenant, donc les séances en cours et à venir',
  })
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  @IsOptional()
  from?: Date;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'Séances qui commencent avant cette date (ISO 8601)',
  })
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  @IsOptional()
  to?: Date;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description:
      'Séances qui commencent à partir de cette date (ISO 8601), contrairement à `from` qui garde celles déjà commencées',
  })
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  @IsOptional()
  startsFrom?: Date;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID()
  @IsOptional()
  campaignId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID()
  @IsOptional()
  gameSystemId?: string;

  @ApiPropertyOptional({
    enum: SessionStatus,
    description: 'Par défaut : toutes sauf les séances annulées',
  })
  @IsEnum(SessionStatus)
  @IsOptional()
  status?: SessionStatus;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      'true : uniquement les séances où l’utilisateur connecté est MJ ou participant (en attente ou confirmé)',
  })
  @Transform(toBoolean)
  @IsBoolean()
  @IsOptional()
  participating?: boolean;

  @ApiPropertyOptional({
    enum: ParticipationStatus,
    description:
      'Uniquement les séances où la participation de l’utilisateur connecté a ce statut (ex. PENDING : invitations à traiter)',
  })
  @IsEnum(ParticipationStatus)
  @IsOptional()
  participationStatus?: ParticipationStatus;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      'true : uniquement les one-shots ; false : uniquement les séances de campagne',
  })
  @Transform(toBoolean)
  @IsBoolean()
  @IsOptional()
  oneShot?: boolean;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  take?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  skip?: number;
}
