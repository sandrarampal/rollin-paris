import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  CampaignRole,
  ParticipationStatus,
  SessionParticipantRole,
  SessionStatus,
} from '@prisma/client';
import { SessionsService } from './sessions.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';

describe('SessionsService', () => {
  let service: SessionsService;
  let prisma: {
    gameSystem: { findUnique: jest.Mock };
    campaign: { findUnique: jest.Mock };
    locationAvailability: { findMany: jest.Mock };
    campaignMembership: { findMany: jest.Mock };
    session: { findFirst: jest.Mock; create: jest.Mock };
    $transaction: jest.Mock;
    $queryRaw: jest.Mock;
  };

  const gameMasterId = 'gm-1';
  const locationId = 'location-1';
  const startsAt = new Date('2030-01-10T18:00:00.000Z');
  const endsAt = new Date('2030-01-10T21:00:00.000Z');
  const slot = (from: string, to: string) => ({
    startsAt: new Date(from),
    endsAt: new Date(to),
  });
  const oneShot: CreateSessionDto = {
    title: 'Le château de Ravenloft',
    startsAt,
    endsAt,
    locationId,
    gameSystemId: 'system-1',
  };

  beforeEach(async () => {
    prisma = {
      gameSystem: {
        findUnique: jest.fn().mockResolvedValue({ id: 'system-1' }),
      },
      campaign: { findUnique: jest.fn() },
      // Un créneau 18h-22h qui contient la séance 18h-21h
      locationAvailability: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            slot('2030-01-10T18:00:00.000Z', '2030-01-10T22:00:00.000Z'),
          ]),
      },
      campaignMembership: { findMany: jest.fn().mockResolvedValue([]) },
      session: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'session-1' }),
      },
      // Transaction interactive : le callback reçoit le client mocké
      $transaction: jest.fn((callback: (tx: unknown) => Promise<unknown>) =>
        callback(prisma),
      ),
      // lockLocation : le lieu existe
      $queryRaw: jest.fn().mockResolvedValue([{ id: locationId }]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<SessionsService>(SessionsService);
  });

  const createdData = () =>
    (prisma.session.create.mock.calls[0] as [{ data: object }])[0].data;

  describe('create', () => {
    it('creates a one-shot with the game master as confirmed participant', async () => {
      const result = await service.create(oneShot, gameMasterId);

      expect(createdData()).toMatchObject({
        title: oneShot.title,
        startsAt,
        endsAt,
        locationId,
        campaignId: undefined,
        gameSystemId: 'system-1',
        gameMasterId,
        participants: {
          create: [
            {
              userId: gameMasterId,
              role: SessionParticipantRole.GAME_MASTER,
              status: ParticipationStatus.CONFIRMED,
            },
          ],
        },
      });
      expect(prisma.campaignMembership.findMany).not.toHaveBeenCalled();
      expect(result).toEqual({ id: 'session-1' });
    });

    it('checks the slot and the bookings after locking the location', async () => {
      await service.create(oneShot, gameMasterId);

      const lockOrder = prisma.$queryRaw.mock.invocationCallOrder[0];
      expect(
        prisma.locationAvailability.findMany.mock.invocationCallOrder[0],
      ).toBeGreaterThan(lockOrder);
      expect(
        prisma.session.findFirst.mock.invocationCallOrder[0],
      ).toBeGreaterThan(lockOrder);
      expect(prisma.locationAvailability.findMany).toHaveBeenCalledWith({
        where: {
          locationId,
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
        select: { startsAt: true, endsAt: true },
        orderBy: { startsAt: 'asc' },
      });
      expect(prisma.session.findFirst).toHaveBeenCalledWith({
        where: {
          locationId,
          status: { not: SessionStatus.CANCELLED },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
        select: { id: true },
      });
    });

    it('rejects a session ending before it starts', async () => {
      await expect(
        service.create({ ...oneShot, endsAt: startsAt }, gameMasterId),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a session starting in the past', async () => {
      await expect(
        service.create(
          {
            ...oneShot,
            startsAt: new Date('2020-01-10T18:00:00.000Z'),
            endsAt: new Date('2020-01-10T21:00:00.000Z'),
          },
          gameMasterId,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws GAME_SYSTEM_NOT_FOUND for an unknown game system', async () => {
      prisma.gameSystem.findUnique.mockResolvedValue(null);

      await expect(service.create(oneShot, gameMasterId)).rejects.toMatchObject(
        {
          response: { code: 'GAME_SYSTEM_NOT_FOUND' },
        },
      );
    });

    it('rejects a one-shot without game system before querying it', async () => {
      await expect(
        service.create({ ...oneShot, gameSystemId: undefined }, gameMasterId),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.gameSystem.findUnique).not.toHaveBeenCalled();
    });

    it('throws LOCATION_NOT_FOUND when the location does not exist', async () => {
      prisma.$queryRaw.mockResolvedValue([]);

      const creation = service.create(oneShot, gameMasterId);
      await expect(creation).rejects.toBeInstanceOf(NotFoundException);
      await expect(creation).rejects.toMatchObject({
        response: { code: 'LOCATION_NOT_FOUND' },
      });
      expect(prisma.session.create).not.toHaveBeenCalled();
    });

    it('throws OUTSIDE_LOCATION_AVAILABILITY when no slot contains the range', async () => {
      prisma.locationAvailability.findMany.mockResolvedValue([]);

      const creation = service.create(oneShot, gameMasterId);
      await expect(creation).rejects.toBeInstanceOf(ConflictException);
      await expect(creation).rejects.toMatchObject({
        response: { code: 'OUTSIDE_LOCATION_AVAILABILITY' },
      });
      expect(prisma.session.create).not.toHaveBeenCalled();
    });

    it('accepts a session spanning two contiguous slots', async () => {
      prisma.locationAvailability.findMany.mockResolvedValue([
        slot('2030-01-10T14:00:00.000Z', '2030-01-10T19:00:00.000Z'),
        slot('2030-01-10T19:00:00.000Z', '2030-01-10T23:00:00.000Z'),
      ]);

      await service.create(oneShot, gameMasterId);

      expect(prisma.session.create).toHaveBeenCalled();
    });

    it('rejects a session over a gap between two slots', async () => {
      prisma.locationAvailability.findMany.mockResolvedValue([
        slot('2030-01-10T14:00:00.000Z', '2030-01-10T19:00:00.000Z'),
        slot('2030-01-10T19:30:00.000Z', '2030-01-10T23:00:00.000Z'),
      ]);

      await expect(service.create(oneShot, gameMasterId)).rejects.toMatchObject(
        { response: { code: 'OUTSIDE_LOCATION_AVAILABILITY' } },
      );
      expect(prisma.session.create).not.toHaveBeenCalled();
    });

    it('throws LOCATION_ALREADY_BOOKED when another session overlaps', async () => {
      prisma.session.findFirst.mockResolvedValue({ id: 'other' });

      const creation = service.create(oneShot, gameMasterId);
      await expect(creation).rejects.toBeInstanceOf(ConflictException);
      await expect(creation).rejects.toMatchObject({
        response: { code: 'LOCATION_ALREADY_BOOKED' },
      });
      expect(prisma.session.create).not.toHaveBeenCalled();
    });

    describe('campaign session', () => {
      const campaignSession: CreateSessionDto = {
        ...oneShot,
        gameSystemId: undefined,
        campaignId: 'campaign-1',
      };

      beforeEach(() => {
        prisma.campaign.findUnique.mockResolvedValue({
          gameMasterId,
          gameSystemId: 'campaign-system',
          maxPlayers: 4,
        });
      });

      it('inherits maxPlayers from the campaign unless provided', async () => {
        await service.create(campaignSession, gameMasterId);
        expect(createdData()).toMatchObject({ maxPlayers: 4 });

        prisma.session.create.mockClear();
        await service.create(
          { ...campaignSession, maxPlayers: 6 },
          gameMasterId,
        );
        expect(createdData()).toMatchObject({ maxPlayers: 6 });
      });

      it('enrols the campaign players as pending participants', async () => {
        prisma.campaignMembership.findMany.mockResolvedValue([
          { userId: 'player-1' },
          { userId: 'player-2' },
        ]);

        await service.create(campaignSession, gameMasterId);

        expect(prisma.campaignMembership.findMany).toHaveBeenCalledWith({
          where: {
            campaignId: 'campaign-1',
            role: CampaignRole.PLAYER,
            userId: { not: gameMasterId },
          },
          select: { userId: true },
        });
        expect(createdData()).toMatchObject({
          participants: {
            create: [
              {
                userId: gameMasterId,
                role: SessionParticipantRole.GAME_MASTER,
              },
              ...['player-1', 'player-2'].map((userId) => ({
                userId,
                role: SessionParticipantRole.PLAYER,
                status: ParticipationStatus.PENDING,
              })),
            ],
          },
        });
      });

      it('uses the game system of the campaign', async () => {
        await service.create(campaignSession, gameMasterId);

        expect(prisma.gameSystem.findUnique).not.toHaveBeenCalled();
        expect(createdData()).toMatchObject({
          campaignId: 'campaign-1',
          gameSystemId: 'campaign-system',
        });
      });

      it('rejects a game system different from the campaign one', async () => {
        await expect(
          service.create(
            { ...campaignSession, gameSystemId: 'other-system' },
            gameMasterId,
          ),
        ).rejects.toBeInstanceOf(BadRequestException);
      });

      it('forbids a user who is not the game master of the campaign', async () => {
        await expect(
          service.create(campaignSession, 'someone-else'),
        ).rejects.toBeInstanceOf(ForbiddenException);
        expect(prisma.$transaction).not.toHaveBeenCalled();
      });

      it('throws CAMPAIGN_NOT_FOUND for an unknown campaign', async () => {
        prisma.campaign.findUnique.mockResolvedValue(null);

        await expect(
          service.create(campaignSession, gameMasterId),
        ).rejects.toMatchObject({ response: { code: 'CAMPAIGN_NOT_FOUND' } });
      });
    });
  });
});
