import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  CampaignRole,
  CampaignStatus,
  ExperienceLevel,
} from '@prisma/client';
import { CampaignsService } from './campaigns.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('CampaignsService', () => {
  let service: CampaignsService;
  let prisma: {
    campaign: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    user: { findUnique: jest.Mock };
    gameSystem: { findUnique: jest.Mock };
    campaignMembership: {
      count: jest.Mock;
      deleteMany: jest.Mock;
    };
    campaignApplication: { updateMany: jest.Mock; deleteMany: jest.Mock };
    character: { deleteMany: jest.Mock };
    session: { updateMany: jest.Mock };
    sessionParticipant: { deleteMany: jest.Mock };
    $queryRaw: jest.Mock;
    $transaction: jest.Mock;
  };

  const gameMaster = { id: 'gm-1', pseudo: 'gm' };
  const playerUser = { id: 'pc-1', pseudo: 'player' };
  const gameSystem = { id: 'gs-1', name: 'Dungeons & Dragons' };

  const campaign = {
    id: 'campaign-1',
    name: 'The Lost Mine',
    description: 'A classic starter adventure',
    status: CampaignStatus.OPEN,
    maxPlayers: 5,
    averageSessionDuration: 180,
    experienceLevel: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    gameSystem: { name: gameSystem.name },
    gameSystemId: gameSystem.id,
    gameMaster: { pseudo: gameMaster.pseudo },
    gameMasterId: gameMaster.id,
  };

  beforeEach(async () => {
    prisma = {
      campaign: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      user: { findUnique: jest.fn() },
      gameSystem: { findUnique: jest.fn() },
      campaignMembership: {
        count: jest.fn(),
        deleteMany: jest.fn(),
      },
      campaignApplication: { updateMany: jest.fn(), deleteMany: jest.fn() },
      character: { deleteMany: jest.fn() },
      session: { updateMany: jest.fn() },
      sessionParticipant: { deleteMany: jest.fn() },
      $queryRaw: jest
        .fn()
        .mockResolvedValue([{ status: CampaignStatus.OPEN, maxPlayers: null }]),
      // Callback interactif : le client de transaction est le mock lui-même ; tableau : les promesses
      $transaction: jest.fn((arg: unknown) =>
        typeof arg === 'function'
          ? (arg as (tx: unknown) => unknown)(prisma)
          : Promise.all(arg as Promise<unknown>[]),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns campaigns including gameSystem name and gameMaster pseudo', async () => {
      prisma.campaign.findMany.mockResolvedValue([campaign]);

      const result = await service.findAll();

      expect(prisma.campaign.findMany).toHaveBeenCalledWith({
        where: {},
        include: {
          gameSystem: { select: { name: true } },
          gameMaster: { select: { pseudo: true } },
          _count: {
            select: { memberships: { where: { role: CampaignRole.PLAYER } } },
          },
        },
      });
      expect(result).toEqual([campaign]);
    });

    it('filters by name (case-insensitive), game system and experience level', async () => {
      prisma.campaign.findMany.mockResolvedValue([campaign]);

      await service.findAll({
        name: '  strahd ',
        gameSystemId: 'gs-1',
        experienceLevel: ExperienceLevel.BEGINNER,
      });

      expect(prisma.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            name: { contains: 'strahd', mode: 'insensitive' },
            gameSystemId: 'gs-1',
            experienceLevel: {
              in: [ExperienceLevel.BEGINNER, ExperienceLevel.ALL_LEVELS],
            },
          },
        }),
      );
    });

    it('filters by game system name (case-insensitive)', async () => {
      prisma.campaign.findMany.mockResolvedValue([campaign]);

      await service.findAll({ gameSystemName: ' Donjons ' });

      expect(prisma.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            gameSystem: {
              name: { contains: 'Donjons', mode: 'insensitive' },
            },
          },
        }),
      );
    });

    it('filters by status', async () => {
      prisma.campaign.findMany.mockResolvedValue([campaign]);

      await service.findAll({ status: CampaignStatus.OPEN });

      expect(prisma.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { status: CampaignStatus.OPEN } }),
      );
    });

    it('ignores an empty name search', async () => {
      prisma.campaign.findMany.mockResolvedValue([]);

      await service.findAll({ name: '   ', gameSystemName: ' ' });

      expect(prisma.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
    });
  });

  describe('findMine', () => {
    it('lists the unfinished campaigns the user runs or joined, with their role', async () => {
      prisma.campaign.findMany.mockResolvedValue([
        campaign,
        { ...campaign, id: 'campaign-2', gameMasterId: 'other-gm' },
      ]);

      const result = await service.findMine(gameMaster.id);

      expect(prisma.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { gameMasterId: gameMaster.id },
              { memberships: { some: { userId: gameMaster.id } } },
            ],
            status: { not: CampaignStatus.COMPLETED },
          },
        }),
      );
      expect(result.map((c) => c.myRole)).toEqual([
        CampaignRole.GAME_MASTER,
        CampaignRole.PLAYER,
      ]);
    });

    it('filters by the given status instead', async () => {
      prisma.campaign.findMany.mockResolvedValue([]);

      await service.findMine(playerUser.id, CampaignStatus.COMPLETED);

      const [{ where }] = prisma.campaign.findMany.mock.calls[0] as [
        { where: { status: CampaignStatus } },
      ];
      expect(where.status).toBe(CampaignStatus.COMPLETED);
    });
  });

  describe('findOne', () => {
    it('returns the campaign matching the id', async () => {
      prisma.campaign.findUnique.mockResolvedValue(campaign);

      const result = await service.findOne(campaign.id);

      expect(prisma.campaign.findUnique).toHaveBeenCalledWith({
        where: { id: campaign.id },
        include: {
          gameSystem: { select: { name: true } },
          gameMaster: { select: { pseudo: true } },
          _count: {
            select: { memberships: { where: { role: CampaignRole.PLAYER } } },
          },
          memberships: {
            where: { role: CampaignRole.PLAYER },
            select: { user: { select: { id: true, pseudo: true } } },
            orderBy: { joinedAt: 'asc' },
          },
        },
      });
      expect(result).toEqual(campaign);
    });

    it('throws NotFoundException when no campaign matches', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    const dto = {
      name: campaign.name,
      status: CampaignStatus.OPEN,
      gameSystemId: gameSystem.id,
    };

    it('throws NotFoundException when the game master does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.create(dto, gameMaster.id)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.gameSystem.findUnique).not.toHaveBeenCalled();
      expect(prisma.campaign.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the game system does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(gameMaster);
      prisma.gameSystem.findUnique.mockResolvedValue(null);

      await expect(service.create(dto, gameMaster.id)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.campaign.create).not.toHaveBeenCalled();
    });

    it('creates the campaign when the game master and game system exist', async () => {
      prisma.user.findUnique.mockResolvedValue(gameMaster);
      prisma.gameSystem.findUnique.mockResolvedValue(gameSystem);
      prisma.campaign.create.mockResolvedValue(campaign);

      const result = await service.create(dto, gameMaster.id);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: gameMaster.id },
      });
      expect(prisma.gameSystem.findUnique).toHaveBeenCalledWith({
        where: { id: dto.gameSystemId },
      });
      expect(prisma.campaign.create).toHaveBeenCalledWith({
        data: { ...dto, gameMasterId: gameMaster.id },
      });
      expect(result).toEqual(campaign);
    });
  });

  describe('update', () => {
    const dto = { name: 'Renamed campaign' };

    beforeEach(() => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId: gameMaster.id,
      });
    });

    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(
        service.update('missing-id', dto, gameMaster.id),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException when the user is not the game master', async () => {
      await expect(
        service.update(campaign.id, dto, playerUser.id),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });

    it('updates the campaign when the user is the game master', async () => {
      const updated = { ...campaign, ...dto };
      prisma.campaign.update.mockResolvedValue(updated);

      const result = await service.update(campaign.id, dto, gameMaster.id);

      expect(prisma.campaign.findUnique).toHaveBeenCalledWith({
        where: { id: campaign.id },
        select: { gameMasterId: true },
      });
      expect(prisma.campaign.update).toHaveBeenCalledWith({
        where: { id: campaign.id },
        data: dto,
      });
      expect(prisma.campaignApplication.updateMany).not.toHaveBeenCalled();
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
      expect(result).toEqual(updated);
    });

    it('throws NotFoundException when the new game system does not exist', async () => {
      prisma.gameSystem.findUnique.mockResolvedValue(null);

      await expect(
        service.update(campaign.id, { gameSystemId: 'gs-x' }, gameMaster.id),
      ).rejects.toThrow(NotFoundException);
      // Code métier lu par le formulaire pour cibler le champ système de jeu
      await expect(
        service.update(campaign.id, { gameSystemId: 'gs-x' }, gameMaster.id),
      ).rejects.toMatchObject({ response: { code: 'GAME_SYSTEM_NOT_FOUND' } });
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });

    it('throws ConflictException when maxPlayers is below the accepted players', async () => {
      prisma.campaignMembership.count.mockResolvedValue(4);

      await expect(
        service.update(campaign.id, { maxPlayers: 3 }, gameMaster.id),
      ).rejects.toThrow(ConflictException);
      expect(prisma.campaignMembership.count).toHaveBeenCalledWith({
        where: { campaignId: campaign.id, role: CampaignRole.PLAYER },
      });
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });

    it('checks the accepted players even when maxPlayers is 0', async () => {
      prisma.campaignMembership.count.mockResolvedValue(1);

      await expect(
        service.update(campaign.id, { maxPlayers: 0 }, gameMaster.id),
      ).rejects.toThrow(ConflictException);
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });

    it('accepts a maxPlayers equal to the accepted players', async () => {
      prisma.campaignMembership.count.mockResolvedValue(3);
      prisma.campaign.update.mockResolvedValue(campaign);

      await service.update(campaign.id, { maxPlayers: 3 }, gameMaster.id);

      expect(prisma.campaign.update).toHaveBeenCalled();
    });

    it('allows clearing optional fields with null', async () => {
      const clear = { maxPlayers: null, description: null };
      prisma.campaign.update.mockResolvedValue(campaign);

      await service.update(campaign.id, clear, gameMaster.id);

      expect(prisma.campaignMembership.count).not.toHaveBeenCalled();
      expect(prisma.campaign.update).toHaveBeenCalledWith({
        where: { id: campaign.id },
        data: clear,
      });
    });

    it('rejects pending applications when the campaign stops recruiting', async () => {
      prisma.campaign.update.mockResolvedValue(campaign);

      await service.update(
        campaign.id,
        { status: CampaignStatus.PAUSED },
        gameMaster.id,
      );

      expect(prisma.campaignApplication.updateMany).toHaveBeenCalledWith({
        where: { campaignId: campaign.id, status: ApplicationStatus.PENDING },
        data: { status: ApplicationStatus.REJECTED },
      });
      // Verrou pris avant le rejet : une candidature concurrente attend et voit le nouveau statut
      expect(prisma.$queryRaw).toHaveBeenCalled();
      expect(prisma.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        prisma.campaignApplication.updateMany.mock.invocationCallOrder[0],
      );
    });

    it('keeps pending applications when the campaign stays open', async () => {
      prisma.campaign.update.mockResolvedValue(campaign);

      await service.update(
        campaign.id,
        { status: CampaignStatus.OPEN },
        gameMaster.id,
      );

      expect(prisma.campaignApplication.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('removeMember', () => {
    beforeEach(() => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId: gameMaster.id,
      });
      prisma.campaignMembership.deleteMany.mockResolvedValue({ count: 1 });
    });

    it('throws ForbiddenException when the user is not the game master', async () => {
      await expect(
        service.removeMember(campaign.id, playerUser.id, playerUser.id),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.campaignMembership.deleteMany).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the user is not a player of the campaign', async () => {
      // Aussi le cas d'un retrait concurrent : la membership a déjà disparu
      prisma.campaignMembership.deleteMany.mockResolvedValue({ count: 0 });

      await expect(
        service.removeMember(campaign.id, playerUser.id, gameMaster.id),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.campaignApplication.updateMany).not.toHaveBeenCalled();
      expect(prisma.sessionParticipant.deleteMany).not.toHaveBeenCalled();
    });

    it('only removes a PLAYER membership, never the game master', async () => {
      await service.removeMember(campaign.id, playerUser.id, gameMaster.id);

      expect(prisma.campaignMembership.deleteMany).toHaveBeenCalledWith({
        where: {
          campaignId: campaign.id,
          userId: playerUser.id,
          role: CampaignRole.PLAYER,
        },
      });
    });

    it('rejects the application and unregisters from upcoming sessions', async () => {
      const before = Date.now();

      await service.removeMember(campaign.id, playerUser.id, gameMaster.id);

      expect(prisma.campaignApplication.updateMany).toHaveBeenCalledWith({
        where: { campaignId: campaign.id, applicantId: playerUser.id },
        data: { status: ApplicationStatus.REJECTED },
      });
      const [{ where }] = prisma.sessionParticipant.deleteMany.mock
        .calls[0] as [
        {
          where: {
            userId: string;
            session: { campaignId: string; startsAt: { gte: Date } };
          };
        },
      ];
      expect(where.userId).toBe(playerUser.id);
      expect(where.session.campaignId).toBe(campaign.id);
      // Seules les séances à venir sont concernées
      expect(where.session.startsAt.gte.getTime()).toBeGreaterThanOrEqual(
        before,
      );
    });
  });

  describe('remove', () => {
    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(service.remove('missing-id', gameMaster.id)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.campaign.delete).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException when the user is not the game master', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId: gameMaster.id,
      });

      await expect(service.remove(campaign.id, playerUser.id)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.campaign.delete).not.toHaveBeenCalled();
    });

    it('deletes the campaign and its dependencies when the user is the game master', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId: gameMaster.id,
      });
      prisma.campaign.delete.mockResolvedValue(campaign);

      const result = await service.remove(campaign.id, gameMaster.id);

      const byCampaign = { where: { campaignId: campaign.id } };
      expect(prisma.campaignApplication.deleteMany).toHaveBeenCalledWith(
        byCampaign,
      );
      expect(prisma.campaignMembership.deleteMany).toHaveBeenCalledWith(
        byCampaign,
      );
      expect(prisma.character.deleteMany).toHaveBeenCalledWith(byCampaign);
      expect(prisma.session.updateMany).toHaveBeenCalledWith({
        ...byCampaign,
        data: { campaignId: null },
      });
      expect(prisma.campaign.delete).toHaveBeenCalledWith({
        where: { id: campaign.id },
      });
      expect(result).toEqual(campaign);
    });
  });
});
