import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CampaignStatus } from '@prisma/client';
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
        include: {
          gameSystem: { select: { name: true } },
          gameMaster: { select: { pseudo: true } },
        },
      });
      expect(result).toEqual([campaign]);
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
        },
      });
      expect(result).toEqual(campaign);
    });

    it('returns null when no campaign matches', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      const result = await service.findOne('missing-id');

      expect(result).toBeNull();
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
      expect(prisma.campaign.create).toHaveBeenCalledWith({ data: dto });
      expect(result).toEqual(campaign);
    });
  });

  describe('update', () => {
    it('updates the campaign with the provided data', async () => {
      const dto = { name: 'Renamed campaign' };
      const updated = { ...campaign, ...dto };
      prisma.campaign.update.mockResolvedValue(updated);

      const result = await service.update(campaign.id, dto);

      expect(prisma.campaign.update).toHaveBeenCalledWith({
        where: { id: campaign.id },
        data: dto,
      });
      expect(result).toEqual(updated);
    });
  });

  describe('remove', () => {
    it('deletes the campaign matching the id', async () => {
      prisma.campaign.delete.mockResolvedValue(campaign);

      const result = await service.remove(campaign.id);

      expect(prisma.campaign.delete).toHaveBeenCalledWith({
        where: { id: campaign.id },
      });
      expect(result).toEqual(campaign);
    });
  });
});
