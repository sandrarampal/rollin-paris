import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { SessionStatus } from '@prisma/client';
import { CreateSessionDto } from './create-session.dto';

const invalidProperties = (plain: object) =>
  validateSync(plainToInstance(CreateSessionDto, plain)).map(
    (error) => error.property,
  );

describe('CreateSessionDto', () => {
  const base = {
    title: 'Ravenloft',
    startsAt: '2030-01-10T18:00:00.000Z',
    endsAt: '2030-01-10T21:00:00.000Z',
    locationId: '00000000-0000-4000-8001-000000000001',
  };
  const gameSystemId = '00000000-0000-4000-8000-000000000001';
  const campaignId = '00000000-0000-4000-8000-000000000002';

  it('accepts a one-shot with a game system', () => {
    expect(invalidProperties({ ...base, gameSystemId })).toEqual([]);
  });

  it('requires a game system for a one-shot', () => {
    expect(invalidProperties(base)).toEqual(['gameSystemId']);
  });

  it('does not require a game system for a campaign session', () => {
    expect(invalidProperties({ ...base, campaignId })).toEqual([]);
  });

  it('rejects invalid dates', () => {
    expect(
      invalidProperties({ ...base, gameSystemId, startsAt: 'demain' }),
    ).toEqual(['startsAt']);
  });

  it.each([SessionStatus.CANCELLED, SessionStatus.COMPLETED])(
    'rejects the %s status at creation',
    (status) => {
      expect(invalidProperties({ ...base, gameSystemId, status })).toEqual([
        'status',
      ]);
    },
  );
});
