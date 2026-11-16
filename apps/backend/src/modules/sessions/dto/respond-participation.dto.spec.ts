import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ParticipationStatus } from '@prisma/client';
import { RespondParticipationDto } from './respond-participation.dto';

const isValid = (status: unknown) =>
  validateSync(plainToInstance(RespondParticipationDto, { status })).length ===
  0;

describe('RespondParticipationDto', () => {
  it.each([ParticipationStatus.CONFIRMED, ParticipationStatus.DECLINED])(
    'accepts %s',
    (status) => {
      expect(isValid(status)).toBe(true);
    },
  );

  it.each([
    ParticipationStatus.PENDING,
    ParticipationStatus.CANCELLED,
    ParticipationStatus.REMOVED,
    undefined,
  ])('rejects %p', (status) => {
    expect(isValid(status)).toBe(false);
  });
});
