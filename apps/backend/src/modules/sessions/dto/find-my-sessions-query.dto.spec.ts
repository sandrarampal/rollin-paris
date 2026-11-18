import { ParticipationStatus } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { FindMySessionsQueryDto } from './find-my-sessions-query.dto';

const errorsOf = (plain: object) =>
  validateSync(plainToInstance(FindMySessionsQueryDto, plain)).map(
    (error) => error.property,
  );

describe('FindMySessionsQueryDto', () => {
  it.each([ParticipationStatus.PENDING, ParticipationStatus.CONFIRMED])(
    'accepts the active participation status %s',
    (participationStatus) => {
      expect(errorsOf({ participationStatus })).toEqual([]);
    },
  );

  it.each([
    ParticipationStatus.DECLINED,
    ParticipationStatus.CANCELLED,
    ParticipationStatus.REMOVED,
  ])(
    'rejects %s, which the always-on participating filter would never match',
    (participationStatus) => {
      expect(errorsOf({ participationStatus })).toEqual([
        'participationStatus',
      ]);
    },
  );
});
