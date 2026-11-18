import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CharactersService } from './characters.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('CharactersService', () => {
  let service: CharactersService;
  let prisma: {
    character: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    campaign: {
      findUnique: jest.Mock;
    };
  };

  const playerId = 'player-1';
  const gameMasterId = 'gm-1';
  const otherUserId = 'other-1';

  const character = {
    id: 'character-1',
    name: 'Onyx Brasswick',
    class: 'wizard',
    race: 'gnome',
    level: 2,
    bio: null,
    stats: { force: 8, intelligence: 17 },
    createdAt: new Date(),
    updatedAt: new Date(),
    campaignId: 'campaign-1',
    playerId,
  };

  // Ce que renvoie la requête de vérification des droits
  const ownership = {
    playerId,
    campaign: { gameMasterId, status: 'OPEN' },
  };
  const completedOwnership = {
    playerId,
    campaign: { gameMasterId, status: 'COMPLETED' },
  };

  beforeEach(async () => {
    prisma = {
      character: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      campaign: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CharactersService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CharactersService>(CharactersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates the character linked to the campaign and the player', async () => {
      const dto = {
        name: character.name,
        class: character.class,
        race: character.race,
        level: character.level,
        stats: character.stats,
        campaignId: character.campaignId,
      };
      prisma.campaign.findUnique.mockResolvedValue({
        status: 'OPEN',
        memberships: [{ id: 'membership-1' }],
      });
      prisma.character.create.mockResolvedValue(character);

      const result = await service.create(dto, playerId);

      expect(prisma.character.create).toHaveBeenCalledWith({
        data: {
          name: dto.name,
          class: dto.class,
          race: dto.race,
          level: dto.level,
          bio: undefined,
          stats: dto.stats,
          campaign: { connect: { id: dto.campaignId } },
          player: { connect: { id: playerId } },
        },
      });
      expect(result).toBe(character);
    });

    const minimalDto = { name: 'Onyx', campaignId: 'campaign-1' };

    it('throws ForbiddenException for a non-player (game master included)', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        status: 'OPEN',
        memberships: [],
      });

      await expect(
        service.create(minimalDto, gameMasterId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.character.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the campaign is completed', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        status: 'COMPLETED',
        memberships: [{ id: 'membership-1' }],
      });

      await expect(service.create(minimalDto, playerId)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(prisma.character.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(service.create(minimalDto, playerId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.character.create).not.toHaveBeenCalled();
    });
  });

  describe('findAllInCampaign', () => {
    const campaignId = character.campaignId;

    it('returns the characters for a campaign member', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId,
        memberships: [{ id: 'membership-1' }],
      });
      prisma.character.findMany.mockResolvedValue([character]);

      const result = await service.findAllInCampaign(campaignId, playerId);

      expect(prisma.campaign.findUnique).toHaveBeenCalledWith({
        where: { id: campaignId },
        select: {
          gameMasterId: true,
          memberships: { where: { userId: playerId }, select: { id: true } },
        },
      });
      expect(prisma.character.findMany).toHaveBeenCalledWith({
        where: { campaignId },
        include: { player: { select: { id: true, pseudo: true } } },
        orderBy: { createdAt: 'asc' },
      });
      expect(result).toEqual([character]);
    });

    it('returns the characters for the game master without membership', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId,
        memberships: [],
      });
      prisma.character.findMany.mockResolvedValue([character]);

      const result = await service.findAllInCampaign(campaignId, gameMasterId);

      expect(result).toEqual([character]);
    });

    it('throws ForbiddenException for a non-member', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId,
        memberships: [],
      });

      await expect(
        service.findAllInCampaign(campaignId, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.character.findMany).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(
        service.findAllInCampaign('missing', playerId),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.character.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('returns the character for a campaign member', async () => {
      prisma.character.findUnique.mockResolvedValue(character);
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId,
        memberships: [{ id: 'membership-1' }],
      });

      const result = await service.findOne(character.id, playerId);

      expect(prisma.character.findUnique).toHaveBeenCalledWith({
        where: { id: character.id },
        include: {
          campaign: { select: { name: true } },
          player: { select: { pseudo: true } },
        },
      });
      expect(prisma.campaign.findUnique).toHaveBeenCalledWith({
        where: { id: character.campaignId },
        select: {
          gameMasterId: true,
          memberships: { where: { userId: playerId }, select: { id: true } },
        },
      });
      expect(result).toBe(character);
    });

    it('returns the character for the game master without membership', async () => {
      prisma.character.findUnique.mockResolvedValue(character);
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId,
        memberships: [],
      });

      const result = await service.findOne(character.id, gameMasterId);

      expect(result).toBe(character);
    });

    it('throws ForbiddenException for a non-member', async () => {
      prisma.character.findUnique.mockResolvedValue(character);
      prisma.campaign.findUnique.mockResolvedValue({
        gameMasterId,
        memberships: [],
      });

      await expect(
        service.findOne(character.id, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws NotFoundException when the character does not exist', async () => {
      prisma.character.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing', playerId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.campaign.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const dto = { level: 3 };

    it('lets the player update their character', async () => {
      prisma.character.findUnique.mockResolvedValue(ownership);
      prisma.character.update.mockResolvedValue({ ...character, ...dto });

      const result = await service.update(character.id, dto, playerId);

      expect(prisma.character.update).toHaveBeenCalledWith({
        where: { id: character.id },
        data: dto,
      });
      expect(result).toEqual({ ...character, ...dto });
    });

    it('lets the game master update the character', async () => {
      prisma.character.findUnique.mockResolvedValue(ownership);
      prisma.character.update.mockResolvedValue({ ...character, ...dto });

      await service.update(character.id, dto, gameMasterId);

      expect(prisma.character.update).toHaveBeenCalled();
    });

    it('throws ForbiddenException for another user', async () => {
      prisma.character.findUnique.mockResolvedValue(ownership);

      await expect(
        service.update(character.id, dto, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.character.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the character does not exist', async () => {
      prisma.character.findUnique.mockResolvedValue(null);

      await expect(
        service.update('missing', dto, playerId),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.character.update).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the campaign is completed', async () => {
      prisma.character.findUnique.mockResolvedValue(completedOwnership);

      await expect(
        service.update(character.id, dto, playerId),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.character.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('lets the player delete their character', async () => {
      prisma.character.findUnique.mockResolvedValue(ownership);
      prisma.character.delete.mockResolvedValue(character);

      const result = await service.remove(character.id, playerId);

      expect(prisma.character.delete).toHaveBeenCalledWith({
        where: { id: character.id },
      });
      expect(result).toBe(character);
    });

    it('lets the game master delete the character', async () => {
      prisma.character.findUnique.mockResolvedValue(ownership);
      prisma.character.delete.mockResolvedValue(character);

      await service.remove(character.id, gameMasterId);

      expect(prisma.character.delete).toHaveBeenCalled();
    });

    it('throws ForbiddenException for another user', async () => {
      prisma.character.findUnique.mockResolvedValue(ownership);

      await expect(
        service.remove(character.id, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.character.delete).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the character does not exist', async () => {
      prisma.character.findUnique.mockResolvedValue(null);

      await expect(service.remove('missing', playerId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.character.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the campaign is completed', async () => {
      prisma.character.findUnique.mockResolvedValue(completedOwnership);

      await expect(
        service.remove(character.id, playerId),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.character.delete).not.toHaveBeenCalled();
    });
  });
});
