import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { SessionStatus } from '@prisma/client';
import { UpdateSessionDto } from './update-session.dto';

const invalidProperties = (plain: object) =>
  validateSync(plainToInstance(UpdateSessionDto, plain)).map(
    (error) => error.property,
  );

describe('UpdateSessionDto', () => {
  it('accepts an empty body', () => {
    expect(invalidProperties({})).toEqual([]);
  });

  it('accepts null on optional columns', () => {
    expect(
      invalidProperties({ theme: null, maxPlayers: null, locationNote: null }),
    ).toEqual([]);
  });

  it('rejects null on required columns', () => {
    expect(
      invalidProperties({
        title: null,
        startsAt: null,
        status: null,
        locationId: null,
      }),
    ).toEqual(['title', 'startsAt', 'status', 'locationId']);
  });

  it.each([SessionStatus.CANCELLED, SessionStatus.COMPLETED])(
    'rejects the %s status (cancel has its own route)',
    (status) => {
      expect(invalidProperties({ status })).toEqual(['status']);
    },
  );

  it('accepts the PUBLISHED status', () => {
    expect(invalidProperties({ status: SessionStatus.PUBLISHED })).toEqual([]);
  });
});
