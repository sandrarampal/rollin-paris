import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsOptional } from 'class-validator';

export class FindAvailabilitiesQueryDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-11-16T00:00:00.000Z',
    description: 'Début de la période (ISO 8601). Par défaut : maintenant',
  })
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  @IsOptional()
  from?: Date;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-12-16T00:00:00.000Z',
    description:
      'Fin de la période (ISO 8601). Par défaut : 30 jours après from, 90 jours maximum',
  })
  @Type(() => Date)
  @IsDate({ message: '$property must be a valid ISO 8601 date' })
  @IsOptional()
  to?: Date;
}
