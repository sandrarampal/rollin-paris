import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CampaignRole, CampaignStatus, ExperienceLevel } from '@prisma/client';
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

    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(
        service.update('missing-id', dto, gameMaster.id),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException when the user is not the game master', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId: gameMaster.id,
      });

      await expect(
        service.update(campaign.id, dto, playerUser.id),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });

    it('updates the campaign when the user is the game master', async () => {
      const updated = { ...campaign, ...dto };
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId: gameMaster.id,
      });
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
      expect(result).toEqual(updated);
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

    it('deletes the campaign when the user is the game master', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId: gameMaster.id,
      });
      prisma.campaign.delete.mockResolvedValue(campaign);

      const result = await service.remove(campaign.id, gameMaster.id);

      expect(prisma.campaign.findUnique).toHaveBeenCalledWith({
        where: { id: campaign.id },
        select: { gameMasterId: true },
      });
      expect(prisma.campaign.delete).toHaveBeenCalledWith({
        where: { id: campaign.id },
      });
      expect(result).toEqual(campaign);
    });
  });
});
