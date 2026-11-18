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
    user: { findUnique: jest.Mock };
    campaign: { findUnique: jest.Mock };
    locationAvailability: { findMany: jest.Mock };
    campaignMembership: { findMany: jest.Mock; findFirst: jest.Mock };
    session: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    sessionParticipant: {
      count: jest.Mock;
      updateMany: jest.Mock;
      deleteMany: jest.Mock;
      findUnique: jest.Mock;
      upsert: jest.Mock;
    };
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
      user: { findUnique: jest.fn().mockResolvedValue({ id: 'player-1' }) },
      campaign: { findUnique: jest.fn() },
      // Un créneau 18h-22h qui contient la séance 18h-21h
      locationAvailability: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            slot('2030-01-10T18:00:00.000Z', '2030-01-10T22:00:00.000Z'),
          ]),
      },
      campaignMembership: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
      },
      session: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        update: jest.fn().mockResolvedValue({ id: 'session-1' }),
        delete: jest.fn().mockResolvedValue({ id: 'session-1' }),
        create: jest.fn().mockResolvedValue({ id: 'session-1' }),
      },
      sessionParticipant: {
        count: jest.fn().mockResolvedValue(0),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn((args: { create: { role: string; status: string } }) =>
          Promise.resolve({
            role: args.create.role,
            status: args.create.status,
          }),
        ),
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

  describe('findAll', () => {
    const userId = 'user-1';
    const now = new Date('2030-01-01T00:00:00.000Z');
    const visibleToUser = {
      OR: [{ status: { not: SessionStatus.DRAFT } }, { gameMasterId: userId }],
    };
    const findManyArgs = () =>
      (
        prisma.session.findMany.mock.calls[0] as [
          { where: { AND: object[] }; [key: string]: unknown },
        ]
      )[0];
    const whereOf = () => findManyArgs().where.AND;

    beforeEach(() => jest.useFakeTimers().setSystemTime(now));
    afterEach(() => jest.useRealTimers());

    it('lists the visible, non-cancelled sessions from now, by start date', async () => {
      await service.findAll({}, userId);

      expect(findManyArgs()).toMatchObject({
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      });
      expect(whereOf()).toEqual([
        visibleToUser,
        {
          endsAt: { gt: now },
          status: { not: SessionStatus.CANCELLED },
          campaignId: undefined,
          locationId: undefined,
          gameSystemId: undefined,
        },
        {},
        {},
        {},
      ]);
    });

    it('paginates with 20 items by default and counts with the same filter', async () => {
      prisma.session.count.mockResolvedValue(42);

      const page = await service.findAll({}, userId);

      expect(findManyArgs()).toMatchObject({ take: 20, skip: 0 });
      expect(prisma.session.count).toHaveBeenCalledWith({
        where: findManyArgs().where,
      });
      expect(page).toEqual({ items: [], total: 42, take: 20, skip: 0 });
    });

    it('uses the requested page', async () => {
      const page = await service.findAll({ take: 5, skip: 10 }, userId);

      expect(findManyArgs()).toMatchObject({ take: 5, skip: 10 });
      expect(page).toMatchObject({ take: 5, skip: 10 });
    });

    it('replaces participants by seats and the user participation', async () => {
      prisma.session.findMany.mockResolvedValue([
        {
          id: 'session-1',
          maxPlayers: 4,
          participants: [
            {
              userId: 'gm-1',
              role: SessionParticipantRole.GAME_MASTER,
              status: ParticipationStatus.CONFIRMED,
            },
            {
              userId: 'player-1',
              role: SessionParticipantRole.PLAYER,
              status: ParticipationStatus.CONFIRMED,
            },
            {
              userId,
              role: SessionParticipantRole.PLAYER,
              status: ParticipationStatus.PENDING,
            },
          ],
        },
      ]);

      const { items } = await service.findAll({}, userId);

      expect(items).toEqual([
        {
          id: 'session-1',
          maxPlayers: 4,
          seats: { max: 4, confirmed: 1, pending: 1, remaining: 3 },
          myParticipation: {
            role: SessionParticipantRole.PLAYER,
            status: ParticipationStatus.PENDING,
          },
        },
      ]);
    });

    it('applies the period, status and id filters', async () => {
      const from = new Date('2030-02-01T00:00:00.000Z');
      const to = new Date('2030-03-01T00:00:00.000Z');

      await service.findAll(
        {
          from,
          to,
          status: SessionStatus.CANCELLED,
          campaignId: 'campaign-1',
          locationId,
          gameSystemId: 'system-1',
        },
        userId,
      );

      expect(whereOf()[1]).toEqual({
        endsAt: { gt: from },
        startsAt: { lt: to },
        status: SessionStatus.CANCELLED,
        campaignId: 'campaign-1',
        locationId,
        gameSystemId: 'system-1',
      });
    });

    it('keeps only the sessions the user runs or takes part in', async () => {
      await service.findAll({ participating: true }, userId);

      expect(whereOf()[2]).toEqual({
        OR: [
          { gameMasterId: userId },
          {
            participants: {
              some: {
                userId,
                status: {
                  in: [
                    ParticipationStatus.PENDING,
                    ParticipationStatus.CONFIRMED,
                  ],
                },
              },
            },
          },
        ],
      });
    });

    it('keeps only the sessions where the user participation has the given status', async () => {
      await service.findAll(
        { participationStatus: ParticipationStatus.PENDING },
        userId,
      );

      expect(whereOf()[3]).toEqual({
        participants: {
          some: { userId, status: ParticipationStatus.PENDING },
        },
      });
    });

    it.each([
      [true, null],
      [false, { not: null }],
    ])('filters oneShot=%p on campaignId %p', async (oneShot, campaignId) => {
      await service.findAll({ oneShot }, userId);

      expect(whereOf()).toContainEqual({ campaignId });
    });

    it('rejects oneShot=true with a campaignId', async () => {
      await expect(
        service.findAll({ oneShot: true, campaignId: 'campaign-1' }, userId),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.session.findMany).not.toHaveBeenCalled();
    });

    it('rejects a period where to is not after from', async () => {
      await expect(service.findAll({ to: now }, userId)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.session.findMany).not.toHaveBeenCalled();
    });

    it('keeps only the sessions starting from startsFrom', async () => {
      const startsFrom = new Date('2030-02-01T00:00:00.000Z');
      const to = new Date('2030-02-02T00:00:00.000Z');

      await service.findAll({ startsFrom, to }, userId);

      expect(whereOf()[1]).toMatchObject({
        endsAt: { gt: now },
        startsAt: { gte: startsFrom, lt: to },
      });
    });

    it('rejects a period where to is not after startsFrom', async () => {
      const startsFrom = new Date('2030-02-01T00:00:00.000Z');

      await expect(
        service.findAll({ startsFrom, to: startsFrom }, userId),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.session.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    const userId = 'user-1';
    const user = (id: string) => ({ id, pseudo: id, avatarUrl: null });

    it('returns the visible session with seats, participation and active participants', async () => {
      prisma.session.findFirst.mockResolvedValue({
        id: 'session-1',
        maxPlayers: null,
        participants: [
          {
            userId: 'gm-1',
            role: SessionParticipantRole.GAME_MASTER,
            status: ParticipationStatus.CONFIRMED,
            user: user('gm-1'),
          },
          // L'utilisateur a décliné : son statut s'affiche, mais pas dans la liste
          {
            userId,
            role: SessionParticipantRole.PLAYER,
            status: ParticipationStatus.DECLINED,
            user: user(userId),
          },
        ],
      });

      const session = await service.findOne('session-1', userId);

      expect(prisma.session.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 'session-1',
            OR: [
              { status: { not: SessionStatus.DRAFT } },
              { gameMasterId: userId },
            ],
          },
        }) as object,
      );
      expect(session).toEqual({
        id: 'session-1',
        maxPlayers: null,
        seats: { max: null, confirmed: 0, pending: 0, remaining: null },
        myParticipation: {
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.DECLINED,
        },
        participants: [
          {
            role: SessionParticipantRole.GAME_MASTER,
            status: ParticipationStatus.CONFIRMED,
            user: user('gm-1'),
          },
        ],
      });
    });

    it('also loads the removed players, for the game master only', async () => {
      prisma.session.findFirst.mockResolvedValue(null);

      await service.findOne('session-1', userId).catch(() => undefined);

      const args = prisma.session.findFirst.mock.calls[0] as [
        { include: { participants: { where: object } } },
      ];
      expect(args[0].include.participants.where).toEqual({
        OR: [
          {
            status: {
              in: [ParticipationStatus.PENDING, ParticipationStatus.CONFIRMED],
            },
          },
          { userId },
          {
            status: ParticipationStatus.REMOVED,
            session: { gameMasterId: userId },
          },
        ],
      });
    });

    it('lists the removed players to the game master so they can be reinstated', async () => {
      const removed = {
        userId: 'player-2',
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.REMOVED,
        user: user('player-2'),
      };
      prisma.session.findFirst.mockResolvedValue({
        id: 'session-1',
        gameMasterId: userId,
        maxPlayers: 4,
        participants: [removed],
      });

      const session = await service.findOne('session-1', userId);

      expect(session.participants).toEqual([
        {
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.REMOVED,
          user: user('player-2'),
        },
      ]);
      expect(session.seats.remaining).toBe(4);
    });

    it('hides a removed player from the list shown to that player', async () => {
      prisma.session.findFirst.mockResolvedValue({
        id: 'session-1',
        gameMasterId: 'gm-1',
        maxPlayers: null,
        participants: [
          {
            userId,
            role: SessionParticipantRole.PLAYER,
            status: ParticipationStatus.REMOVED,
            user: user(userId),
          },
        ],
      });

      const session = await service.findOne('session-1', userId);

      expect(session.participants).toEqual([]);
      expect(session.myParticipation?.status).toBe(ParticipationStatus.REMOVED);
    });

    it('throws NotFoundException for a missing session or a draft of another GM', async () => {
      prisma.session.findFirst.mockResolvedValue(null);

      await expect(service.findOne('session-1', userId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const sessionId = 'session-1';
    const current = {
      status: SessionStatus.PUBLISHED,
      startsAt,
      endsAt,
      locationId,
      gameMasterId,
      campaignId: null as string | null,
    };
    // 1er $queryRaw : lockSession, les suivants : lockLocation (lieu trouvé)
    const lockReturns = (session: object | undefined) =>
      prisma.$queryRaw.mockResolvedValueOnce(session ? [session] : []);
    const updatedData = () =>
      (prisma.session.update.mock.calls[0] as [{ data: object }])[0].data;

    beforeEach(() => lockReturns(current));

    it('updates the provided fields only', async () => {
      const result = await service.update(
        sessionId,
        { title: 'Nouveau titre', theme: null },
        gameMasterId,
      );

      expect(prisma.session.update).toHaveBeenCalledWith({
        where: { id: sessionId },
        data: expect.objectContaining({
          title: 'Nouveau titre',
          theme: null,
          startsAt: undefined,
          locationId: undefined,
        }) as object,
      });
      expect(result).toEqual({ id: 'session-1' });
    });

    it('does not re-check the booking when time and location are unchanged', async () => {
      await service.update(sessionId, { title: 'Nouveau titre' }, gameMasterId);

      expect(prisma.locationAvailability.findMany).not.toHaveBeenCalled();
    });

    it('re-checks the booking of a moved session, excluding itself', async () => {
      const later = {
        startsAt: new Date('2030-01-10T19:00:00.000Z'),
        endsAt: new Date('2030-01-10T22:00:00.000Z'),
      };

      await service.update(sessionId, later, gameMasterId);

      expect(prisma.session.findFirst).toHaveBeenCalledWith({
        where: {
          locationId,
          status: { not: SessionStatus.CANCELLED },
          startsAt: { lt: later.endsAt },
          endsAt: { gt: later.startsAt },
          id: { not: sessionId },
        },
        select: { id: true },
      });
      expect(updatedData()).toMatchObject(later);
    });

    it('puts confirmed players back to pending when the session moves', async () => {
      await service.update(
        sessionId,
        { locationId: 'location-2' },
        gameMasterId,
      );

      expect(prisma.sessionParticipant.updateMany).toHaveBeenCalledWith({
        where: {
          sessionId,
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.CONFIRMED,
        },
        data: { status: ParticipationStatus.PENDING },
      });
    });

    it('keeps participations when the session does not move', async () => {
      await service.update(
        sessionId,
        { title: 'Nouveau titre', startsAt },
        gameMasterId,
      );

      expect(prisma.sessionParticipant.updateMany).not.toHaveBeenCalled();
    });

    it('skips the confirmed players check when the session moves', async () => {
      prisma.sessionParticipant.count.mockResolvedValue(3);

      await service.update(
        sessionId,
        { maxPlayers: 2, locationId: 'location-2' },
        gameMasterId,
      );

      expect(prisma.sessionParticipant.count).not.toHaveBeenCalled();
      expect(updatedData()).toMatchObject({ maxPlayers: 2 });
    });

    it('rejects a move onto a booked range', async () => {
      prisma.session.findFirst.mockResolvedValue({ id: 'other' });

      await expect(
        service.update(sessionId, { locationId: 'location-2' }, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'LOCATION_ALREADY_BOOKED' },
      });
      expect(prisma.session.update).not.toHaveBeenCalled();
    });

    it('checks the merged range: a new end before the current start is rejected', async () => {
      await expect(
        service.update(
          sessionId,
          { endsAt: new Date('2030-01-10T17:00:00.000Z') },
          gameMasterId,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects going back from published to draft', async () => {
      await expect(
        service.update(
          sessionId,
          { status: SessionStatus.DRAFT },
          gameMasterId,
        ),
      ).rejects.toMatchObject({
        response: { code: 'INVALID_STATUS_TRANSITION' },
      });
    });

    it.each([SessionStatus.CANCELLED, SessionStatus.COMPLETED])(
      'rejects any change on a %s session',
      async (status) => {
        prisma.$queryRaw.mockReset();
        lockReturns({ ...current, status });

        await expect(
          service.update(sessionId, { title: 'Titre' }, gameMasterId),
        ).rejects.toMatchObject({ response: { code: 'SESSION_CLOSED' } });
      },
    );

    it('rejects any change on a session that has started', async () => {
      prisma.$queryRaw.mockReset();
      lockReturns({
        ...current,
        startsAt: new Date('2020-01-10T18:00:00.000Z'),
        endsAt: new Date('2020-01-10T21:00:00.000Z'),
      });

      await expect(
        service.update(sessionId, { title: 'Titre' }, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'SESSION_ALREADY_STARTED' },
      });
    });

    it('rejects a maxPlayers below the confirmed players', async () => {
      prisma.sessionParticipant.count.mockResolvedValue(3);

      await expect(
        service.update(sessionId, { maxPlayers: 2 }, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'MAX_PLAYERS_BELOW_CONFIRMED' },
      });
      expect(prisma.sessionParticipant.count).toHaveBeenCalledWith({
        where: {
          sessionId,
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.CONFIRMED,
        },
      });
    });

    it('accepts removing the player limit', async () => {
      await service.update(sessionId, { maxPlayers: null }, gameMasterId);

      expect(prisma.sessionParticipant.count).not.toHaveBeenCalled();
      expect(updatedData()).toMatchObject({ maxPlayers: null });
    });

    it('forbids a user who is not the game master', async () => {
      await expect(
        service.update(sessionId, { title: 'Titre' }, 'someone-else'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('hides the draft of another game master behind a 404', async () => {
      prisma.$queryRaw.mockReset();
      lockReturns({ ...current, status: SessionStatus.DRAFT });

      await expect(
        service.update(sessionId, { title: 'Titre' }, 'someone-else'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws NotFoundException for a missing session', async () => {
      prisma.$queryRaw.mockReset();
      lockReturns(undefined);

      await expect(
        service.update(sessionId, { title: 'Titre' }, gameMasterId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects another game system for a campaign session', async () => {
      prisma.$queryRaw.mockReset();
      lockReturns({ ...current, campaignId: 'campaign-1' });
      prisma.campaign.findUnique.mockResolvedValue({
        gameSystemId: 'campaign-system',
      });

      await expect(
        service.update(sessionId, { gameSystemId: 'other' }, gameMasterId),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws GAME_SYSTEM_NOT_FOUND for an unknown game system on a one-shot', async () => {
      prisma.gameSystem.findUnique.mockResolvedValue(null);

      await expect(
        service.update(sessionId, { gameSystemId: 'unknown' }, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'GAME_SYSTEM_NOT_FOUND' } });
    });
  });

  describe('cancel', () => {
    const sessionId = 'session-1';
    const current = {
      status: SessionStatus.PUBLISHED,
      startsAt,
      endsAt,
      locationId,
      gameMasterId,
      campaignId: null,
    };

    beforeEach(() => prisma.$queryRaw.mockResolvedValueOnce([current]));

    it('cancels the session and the active participations of its players', async () => {
      prisma.session.update.mockResolvedValue({
        id: sessionId,
        status: SessionStatus.CANCELLED,
      });

      const result = await service.cancel(sessionId, gameMasterId);

      expect(prisma.sessionParticipant.updateMany).toHaveBeenCalledWith({
        where: {
          sessionId,
          role: SessionParticipantRole.PLAYER,
          status: {
            in: [ParticipationStatus.PENDING, ParticipationStatus.CONFIRMED],
          },
        },
        data: { status: ParticipationStatus.CANCELLED },
      });
      expect(prisma.session.update).toHaveBeenCalledWith({
        where: { id: sessionId },
        data: { status: SessionStatus.CANCELLED },
      });
      expect(result).toEqual({
        id: sessionId,
        status: SessionStatus.CANCELLED,
      });
      // Une annulation libère la plage : rien à revérifier
      expect(prisma.locationAvailability.findMany).not.toHaveBeenCalled();
    });

    it('rejects an already cancelled session', async () => {
      prisma.$queryRaw.mockReset();
      prisma.$queryRaw.mockResolvedValueOnce([
        { ...current, status: SessionStatus.CANCELLED },
      ]);

      await expect(
        service.cancel(sessionId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'SESSION_CLOSED' } });
      expect(prisma.sessionParticipant.updateMany).not.toHaveBeenCalled();
    });

    it('forbids a user who is not the game master', async () => {
      await expect(
        service.cancel(sessionId, 'someone-else'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.session.update).not.toHaveBeenCalled();
    });
  });

  describe('respond', () => {
    const sessionId = 'session-1';
    const playerId = 'player-1';
    const published = {
      status: SessionStatus.PUBLISHED,
      startsAt,
      endsAt,
      locationId,
      gameMasterId,
      campaignId: null as string | null,
      maxPlayers: null as number | null,
    };
    const confirm = { status: ParticipationStatus.CONFIRMED };
    const decline = { status: ParticipationStatus.DECLINED };
    const locked = (session: object | null) => {
      prisma.$queryRaw.mockReset();
      prisma.$queryRaw.mockResolvedValueOnce(session ? [session] : []);
    };

    beforeEach(() => locked(published));

    it('lets anyone join a published one-shot as a confirmed player', async () => {
      const result = await service.respond(sessionId, confirm, playerId);

      expect(prisma.sessionParticipant.upsert).toHaveBeenCalledWith({
        where: { sessionId_userId: { sessionId, userId: playerId } },
        create: {
          sessionId,
          userId: playerId,
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.CONFIRMED,
        },
        update: { status: ParticipationStatus.CONFIRMED },
        select: { role: true, status: true },
      });
      expect(result).toEqual({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.CONFIRMED,
      });
      expect(prisma.campaignMembership.findFirst).not.toHaveBeenCalled();
    });

    it('lets an invited player decline', async () => {
      prisma.sessionParticipant.findUnique.mockResolvedValue({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.PENDING,
      });

      await service.respond(sessionId, decline, playerId);

      expect(prisma.sessionParticipant.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: { status: ParticipationStatus.DECLINED },
        }) as object,
      );
      expect(prisma.sessionParticipant.count).not.toHaveBeenCalled();
    });

    it('returns the participation unchanged when the answer is the same', async () => {
      const participation = {
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.CONFIRMED,
      };
      prisma.sessionParticipant.findUnique.mockResolvedValue(participation);

      await expect(service.respond(sessionId, confirm, playerId)).resolves.toBe(
        participation,
      );
      expect(prisma.sessionParticipant.upsert).not.toHaveBeenCalled();
    });

    it('rejects declining a one-shot the user does not take part in', async () => {
      await expect(
        service.respond(sessionId, decline, playerId),
      ).rejects.toMatchObject({
        response: { code: 'PARTICIPATION_NOT_FOUND' },
      });
    });

    it('counts the confirmed players under the session lock and rejects when full', async () => {
      locked({ ...published, maxPlayers: 2 });
      prisma.sessionParticipant.count.mockResolvedValue(2);

      await expect(
        service.respond(sessionId, confirm, playerId),
      ).rejects.toMatchObject({ response: { code: 'SESSION_FULL' } });
      expect(prisma.sessionParticipant.count).toHaveBeenCalledWith({
        where: {
          sessionId,
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.CONFIRMED,
        },
      });
      expect(
        prisma.sessionParticipant.count.mock.invocationCallOrder[0],
      ).toBeGreaterThan(prisma.$queryRaw.mock.invocationCallOrder[0]);
      expect(prisma.sessionParticipant.upsert).not.toHaveBeenCalled();
    });

    it('accepts the last seat', async () => {
      locked({ ...published, maxPlayers: 2 });
      prisma.sessionParticipant.count.mockResolvedValue(1);

      await service.respond(sessionId, confirm, playerId);

      expect(prisma.sessionParticipant.upsert).toHaveBeenCalled();
    });

    describe('campaign session', () => {
      beforeEach(() => locked({ ...published, campaignId: 'campaign-1' }));

      it('lets a player of the campaign without invitation join', async () => {
        prisma.campaignMembership.findFirst.mockResolvedValue({ id: 'm-1' });

        await service.respond(sessionId, confirm, playerId);

        expect(prisma.campaignMembership.findFirst).toHaveBeenCalledWith({
          where: {
            campaignId: 'campaign-1',
            userId: playerId,
            role: CampaignRole.PLAYER,
          },
          select: { id: true },
        });
        expect(prisma.sessionParticipant.upsert).toHaveBeenCalled();
      });

      it('forbids users outside the campaign', async () => {
        await expect(
          service.respond(sessionId, confirm, 'outsider'),
        ).rejects.toMatchObject({
          response: { code: 'NOT_A_CAMPAIGN_PLAYER' },
        });
        expect(prisma.sessionParticipant.upsert).not.toHaveBeenCalled();
      });

      it('lets a player invited by the game master confirm without being in the campaign', async () => {
        prisma.sessionParticipant.findUnique.mockResolvedValue({
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.PENDING,
        });

        await service.respond(sessionId, confirm, playerId);

        expect(prisma.campaignMembership.findFirst).not.toHaveBeenCalled();
        expect(prisma.sessionParticipant.upsert).toHaveBeenCalled();
      });

      it('lets an invited player decline', async () => {
        prisma.sessionParticipant.findUnique.mockResolvedValue({
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.PENDING,
        });

        await service.respond(sessionId, decline, playerId);

        expect(prisma.campaignMembership.findFirst).not.toHaveBeenCalled();
        expect(prisma.sessionParticipant.upsert).toHaveBeenCalled();
      });
    });

    it('forbids a removed player from coming back', async () => {
      prisma.sessionParticipant.findUnique.mockResolvedValue({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.REMOVED,
      });

      await expect(
        service.respond(sessionId, confirm, playerId),
      ).rejects.toMatchObject({ response: { code: 'REMOVED_FROM_SESSION' } });
      expect(prisma.sessionParticipant.upsert).not.toHaveBeenCalled();
    });

    it('rejects the game master', async () => {
      await expect(
        service.respond(sessionId, decline, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'GAME_MASTER_PARTICIPATION' },
      });
    });

    it.each([
      ['a missing session', null],
      ['a draft', { ...published, status: SessionStatus.DRAFT }],
    ])('throws NotFoundException for %s', async (_, session) => {
      locked(session);

      await expect(
        service.respond(sessionId, confirm, playerId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it.each([SessionStatus.CANCELLED, SessionStatus.COMPLETED])(
      'rejects a %s session',
      async (status) => {
        locked({ ...published, status });

        await expect(
          service.respond(sessionId, confirm, playerId),
        ).rejects.toMatchObject({ response: { code: 'SESSION_CLOSED' } });
      },
    );

    it('rejects a session that has started', async () => {
      locked({ ...published, startsAt: new Date('2020-01-10T18:00:00.000Z') });

      await expect(
        service.respond(sessionId, confirm, playerId),
      ).rejects.toMatchObject({
        response: { code: 'SESSION_ALREADY_STARTED' },
      });
    });
  });

  describe('inviteParticipant', () => {
    const sessionId = 'session-1';
    const playerId = 'player-1';
    const published = {
      status: SessionStatus.PUBLISHED,
      startsAt,
      endsAt,
      locationId,
      gameMasterId,
      campaignId: 'campaign-1',
      maxPlayers: null,
    };

    beforeEach(() => {
      prisma.$queryRaw.mockReset();
      prisma.$queryRaw.mockResolvedValueOnce([published]);
    });

    it('adds the player as pending, even outside the campaign', async () => {
      await expect(
        service.inviteParticipant(sessionId, playerId, gameMasterId),
      ).resolves.toEqual({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.PENDING,
      });
      expect(prisma.sessionParticipant.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: { status: ParticipationStatus.PENDING },
        }) as object,
      );
      expect(prisma.campaignMembership.findFirst).not.toHaveBeenCalled();
    });

    it('re-invites a player who declined', async () => {
      prisma.sessionParticipant.findUnique.mockResolvedValue({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.DECLINED,
      });

      await service.inviteParticipant(sessionId, playerId, gameMasterId);

      expect(prisma.sessionParticipant.upsert).toHaveBeenCalled();
    });

    it('rejects a user who already takes part in the session', async () => {
      prisma.sessionParticipant.findUnique.mockResolvedValue({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.CONFIRMED,
      });

      await expect(
        service.inviteParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'ALREADY_PARTICIPANT' } });
      expect(prisma.sessionParticipant.upsert).not.toHaveBeenCalled();
    });

    it('rejects a removed player, who must be reinstated instead', async () => {
      prisma.sessionParticipant.findUnique.mockResolvedValue({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.REMOVED,
      });

      await expect(
        service.inviteParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'PLAYER_REMOVED' } });
      expect(prisma.sessionParticipant.upsert).not.toHaveBeenCalled();
    });

    it('throws USER_NOT_FOUND for an unknown user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.inviteParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'USER_NOT_FOUND' } });
    });

    it('forbids a user who is not the game master', async () => {
      await expect(
        service.inviteParticipant(sessionId, playerId, 'someone-else'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.sessionParticipant.upsert).not.toHaveBeenCalled();
    });
  });

  describe('removeParticipant', () => {
    const sessionId = 'session-1';
    const playerId = 'player-1';
    const published = {
      status: SessionStatus.PUBLISHED,
      startsAt,
      endsAt,
      locationId,
      gameMasterId,
      campaignId: null,
      maxPlayers: null,
    };
    const locked = (session: object) => {
      prisma.$queryRaw.mockReset();
      prisma.$queryRaw.mockResolvedValueOnce([session]);
    };

    beforeEach(() => {
      locked(published);
      prisma.sessionParticipant.updateMany.mockResolvedValue({ count: 1 });
    });

    it('cancels the participation of the player', async () => {
      await expect(
        service.removeParticipant(sessionId, playerId, gameMasterId),
      ).resolves.toBeUndefined();

      expect(prisma.sessionParticipant.updateMany).toHaveBeenCalledWith({
        where: {
          sessionId,
          userId: playerId,
          role: SessionParticipantRole.PLAYER,
          status: {
            in: [ParticipationStatus.PENDING, ParticipationStatus.CONFIRMED],
          },
        },
        data: { status: ParticipationStatus.REMOVED },
      });
    });

    it('throws PARTICIPANT_NOT_FOUND when the user is not an active player', async () => {
      prisma.sessionParticipant.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.removeParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'PARTICIPANT_NOT_FOUND' } });
    });

    it('rejects removing the game master', async () => {
      await expect(
        service.removeParticipant(sessionId, gameMasterId, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'GAME_MASTER_PARTICIPATION' },
      });
      expect(prisma.sessionParticipant.updateMany).not.toHaveBeenCalled();
    });

    it('forbids a user who is not the game master', async () => {
      await expect(
        service.removeParticipant(sessionId, playerId, 'someone-else'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.sessionParticipant.updateMany).not.toHaveBeenCalled();
    });

    it('rejects a cancelled session', async () => {
      locked({ ...published, status: SessionStatus.CANCELLED });

      await expect(
        service.removeParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'SESSION_CLOSED' } });
    });

    it('rejects a session that has started', async () => {
      locked({ ...published, startsAt: new Date('2020-01-10T18:00:00.000Z') });

      await expect(
        service.removeParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'SESSION_ALREADY_STARTED' },
      });
    });
  });

  describe('reinstateParticipant', () => {
    const sessionId = 'session-1';
    const playerId = 'player-1';
    const published = {
      status: SessionStatus.PUBLISHED,
      startsAt,
      endsAt,
      locationId,
      gameMasterId,
      campaignId: null,
      maxPlayers: null,
    };
    const locked = (session: object) => {
      prisma.$queryRaw.mockReset();
      prisma.$queryRaw.mockResolvedValueOnce([session]);
    };

    beforeEach(() => {
      locked(published);
      prisma.sessionParticipant.updateMany.mockResolvedValue({ count: 1 });
    });

    it('puts the removed player back to pending', async () => {
      await expect(
        service.reinstateParticipant(sessionId, playerId, gameMasterId),
      ).resolves.toEqual({
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.PENDING,
      });

      expect(prisma.sessionParticipant.updateMany).toHaveBeenCalledWith({
        where: {
          sessionId,
          userId: playerId,
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.REMOVED,
        },
        data: { status: ParticipationStatus.PENDING },
      });
      // Pas de contrôle de places ici : il a lieu quand le joueur reconfirme
      expect(prisma.sessionParticipant.count).not.toHaveBeenCalled();
    });

    it('throws REMOVED_PARTICIPANT_NOT_FOUND when the player was not removed', async () => {
      prisma.sessionParticipant.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.reinstateParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'REMOVED_PARTICIPANT_NOT_FOUND' },
      });
    });

    it('forbids a user who is not the game master', async () => {
      await expect(
        service.reinstateParticipant(sessionId, playerId, 'someone-else'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.sessionParticipant.updateMany).not.toHaveBeenCalled();
    });

    it('rejects a cancelled session', async () => {
      locked({ ...published, status: SessionStatus.CANCELLED });

      await expect(
        service.reinstateParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'SESSION_CLOSED' } });
    });

    it('rejects a session that has started', async () => {
      locked({ ...published, startsAt: new Date('2020-01-10T18:00:00.000Z') });

      await expect(
        service.reinstateParticipant(sessionId, playerId, gameMasterId),
      ).rejects.toMatchObject({
        response: { code: 'SESSION_ALREADY_STARTED' },
      });
    });
  });

  describe('remove', () => {
    const sessionId = 'session-1';
    const draft = {
      status: SessionStatus.DRAFT,
      startsAt,
      endsAt,
      locationId,
      gameMasterId,
      campaignId: null,
      maxPlayers: null,
    };
    const locked = (session: object | null) => {
      prisma.$queryRaw.mockReset();
      prisma.$queryRaw.mockResolvedValueOnce(session ? [session] : []);
    };

    beforeEach(() => locked(draft));

    it('deletes a draft and its participations, under the session lock', async () => {
      await expect(
        service.remove(sessionId, gameMasterId),
      ).resolves.toBeUndefined();

      expect(prisma.sessionParticipant.deleteMany).toHaveBeenCalledWith({
        where: { sessionId },
      });
      expect(prisma.session.delete).toHaveBeenCalledWith({
        where: { id: sessionId },
      });
      const lockOrder = prisma.$queryRaw.mock.invocationCallOrder[0];
      expect(
        prisma.sessionParticipant.deleteMany.mock.invocationCallOrder[0],
      ).toBeGreaterThan(lockOrder);
      expect(prisma.session.delete.mock.invocationCallOrder[0]).toBeGreaterThan(
        prisma.sessionParticipant.deleteMany.mock.invocationCallOrder[0],
      );
    });

    it('deletes a draft whose date has passed', async () => {
      locked({ ...draft, startsAt: new Date('2020-01-10T18:00:00.000Z') });

      await service.remove(sessionId, gameMasterId);

      expect(prisma.session.delete).toHaveBeenCalled();
    });

    it.each([
      SessionStatus.PUBLISHED,
      SessionStatus.CANCELLED,
      SessionStatus.COMPLETED,
    ])('rejects a %s session', async (status) => {
      locked({ ...draft, status });

      await expect(
        service.remove(sessionId, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'SESSION_NOT_DRAFT' } });
      expect(prisma.session.delete).not.toHaveBeenCalled();
    });

    it('forbids a user who is not the game master of a published session', async () => {
      locked({ ...draft, status: SessionStatus.PUBLISHED });

      await expect(
        service.remove(sessionId, 'someone-else'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it.each([
      ['a missing session', null],
      ['the draft of another game master', draft],
    ])('throws NotFoundException for %s', async (_, session) => {
      locked(session);

      await expect(
        service.remove(sessionId, 'someone-else'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.session.delete).not.toHaveBeenCalled();
    });
  });
});
