import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SessionStatus } from '@prisma/client';
import { LocationsService, resolvePeriod } from './locations.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('LocationsService', () => {
  let service: LocationsService;
  let prisma: {
    location: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
    locationAvailability: { findMany: jest.Mock };
    session: { findMany: jest.Mock };
  };

  const location = {
    id: 'location-1',
    name: 'Le Dé à 20 Faces',
    address: '12 rue des Dragons',
    city: 'Paris',
    postalCode: '75011',
    description: null,
    capacity: 6,
  };

  beforeEach(async () => {
    prisma = {
      location: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      locationAvailability: { findMany: jest.fn() },
      session: { findMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<LocationsService>(LocationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns the locations sorted by name', async () => {
      prisma.location.findMany.mockResolvedValue([location]);

      const result = await service.findAll();

      expect(prisma.location.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      });
      expect(result).toEqual([location]);
    });
  });

  describe('findOne', () => {
    it('returns the location with its availabilities', async () => {
      const withAvailabilities = { ...location, availabilities: [] };
      prisma.location.findUnique.mockResolvedValue(withAvailabilities);

      const result = await service.findOne(location.id);

      expect(prisma.location.findUnique).toHaveBeenCalledWith({
        where: { id: location.id },
        include: {
          availabilities: {
            orderBy: { startsAt: 'asc' },
          },
        },
      });
      expect(result).toBe(withAvailabilities);
    });

    it('throws NotFoundException when the location does not exist', async () => {
      prisma.location.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findAvailabilities', () => {
    const from = new Date('2026-11-20T00:00:00.000Z');
    const to = new Date('2026-11-27T00:00:00.000Z');
    const slot = (startsAt: string, endsAt: string, id = 'slot-1') => ({
      id,
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
    });
    const booking = (startsAt: string, endsAt: string) => ({
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
    });

    beforeEach(() => {
      prisma.location.findUnique.mockResolvedValue({ id: location.id });
      prisma.locationAvailability.findMany.mockResolvedValue([]);
      prisma.session.findMany.mockResolvedValue([]);
    });

    it('queries the slots overlapping the period', async () => {
      await service.findAvailabilities(location.id, { from, to });

      expect(prisma.locationAvailability.findMany).toHaveBeenCalledWith({
        where: {
          locationId: location.id,
          startsAt: { lt: to },
          endsAt: { gt: from },
        },
        select: { id: true, startsAt: true, endsAt: true },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('skips the sessions query when no slot is found', async () => {
      await expect(
        service.findAvailabilities(location.id, { from, to }),
      ).resolves.toEqual([]);
      expect(prisma.session.findMany).not.toHaveBeenCalled();
    });

    it('queries non-cancelled sessions over the span of the slots, not only the period', async () => {
      // Créneau à cheval sur le début de la période
      prisma.locationAvailability.findMany.mockResolvedValue([
        slot('2026-11-19T18:00:00Z', '2026-11-20T01:00:00Z', 'night'),
        slot('2026-11-22T13:00:00Z', '2026-11-22T17:00:00Z', 'afternoon'),
      ]);
      const beforePeriod = booking(
        '2026-11-19T18:00:00Z',
        '2026-11-19T20:00:00Z',
      );
      prisma.session.findMany.mockResolvedValue([beforePeriod]);

      const result = await service.findAvailabilities(location.id, {
        from,
        to,
      });

      expect(prisma.session.findMany).toHaveBeenCalledWith({
        where: {
          locationId: location.id,
          status: { not: SessionStatus.CANCELLED },
          startsAt: { lt: new Date('2026-11-22T17:00:00Z') },
          endsAt: { gt: new Date('2026-11-19T18:00:00Z') },
        },
        select: { startsAt: true, endsAt: true },
        orderBy: { startsAt: 'asc' },
      });
      expect(result[0].bookings).toEqual([beforePeriod]);
    });

    it('attaches to each slot only the bookings overlapping it', async () => {
      prisma.locationAvailability.findMany.mockResolvedValue([
        slot('2026-11-21T18:00:00Z', '2026-11-21T22:00:00Z', 'evening'),
        slot('2026-11-22T13:00:00Z', '2026-11-22T17:00:00Z', 'afternoon'),
      ]);
      const inEvening = booking('2026-11-21T18:00:00Z', '2026-11-21T20:00:00Z');
      prisma.session.findMany.mockResolvedValue([
        inEvening,
        // Ends exactly when the afternoon slot starts: not an overlap.
        booking('2026-11-22T11:00:00Z', '2026-11-22T13:00:00Z'),
      ]);

      const result = await service.findAvailabilities(location.id, {
        from,
        to,
      });

      expect(result.map((s) => [s.id, s.bookings])).toEqual([
        ['evening', [inEvening]],
        ['afternoon', []],
      ]);
    });

    it('rejects a period where to is not after from', async () => {
      await expect(
        service.findAvailabilities(location.id, { from, to: from }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a period longer than 90 days', async () => {
      await expect(
        service.findAvailabilities(location.id, {
          from,
          to: new Date('2027-03-01T00:00:00.000Z'),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.location.findUnique).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the location does not exist', async () => {
      prisma.location.findUnique.mockResolvedValue(null);

      await expect(
        service.findAvailabilities('missing', { from, to }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.locationAvailability.findMany).not.toHaveBeenCalled();
    });
  });
  describe('resolvePeriod', () => {
    const now = new Date('2026-11-20T00:00:00.000Z');

    it('defaults to a 30-day period starting now', () => {
      expect(resolvePeriod({}, now)).toEqual({
        startsAt: now,
        endsAt: new Date('2026-12-20T00:00:00.000Z'),
      });
    });

    it('defaults the end to 30 days after a given from', () => {
      const from = new Date('2027-01-01T00:00:00.000Z');

      expect(resolvePeriod({ from }, now).endsAt).toEqual(
        new Date('2027-01-31T00:00:00.000Z'),
      );
    });

    it('accepts a period of exactly 90 days', () => {
      const to = new Date('2027-02-18T00:00:00.000Z');

      expect(resolvePeriod({ from: now, to }, now).endsAt).toEqual(to);
    });
  });
});
