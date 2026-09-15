import { Test, TestingModule } from '@nestjs/testing';
import { GameSystemsService } from './game-systems.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('GameSystemsService', () => {
  let service: GameSystemsService;
  let prisma: {
    gameSystem: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const gameSystem = {
    id: 'gs-1',
    name: 'Dungeons & Dragons',
    description: 'Fantasy TTRPG',
    createdAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      gameSystem: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GameSystemsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<GameSystemsService>(GameSystemsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a game system with the provided data', async () => {
      const dto = { name: gameSystem.name, description: gameSystem.description };
      prisma.gameSystem.create.mockResolvedValue(gameSystem);

      const result = await service.create(dto);

      expect(prisma.gameSystem.create).toHaveBeenCalledWith({ data: dto });
      expect(result).toEqual(gameSystem);
    });
  });

  describe('findAll', () => {
    it('returns all game systems', async () => {
      prisma.gameSystem.findMany.mockResolvedValue([gameSystem]);

      const result = await service.findAll();

      expect(result).toEqual([gameSystem]);
    });
  });

  describe('findOne', () => {
    it('returns the game system matching the id', async () => {
      prisma.gameSystem.findUnique.mockResolvedValue(gameSystem);

      const result = await service.findOne(gameSystem.id);

      expect(prisma.gameSystem.findUnique).toHaveBeenCalledWith({
        where: { id: gameSystem.id },
      });
      expect(result).toEqual(gameSystem);
    });

    it('returns null when no game system matches', async () => {
      prisma.gameSystem.findUnique.mockResolvedValue(null);

      const result = await service.findOne('missing-id');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('updates the game system with the provided data', async () => {
      const dto = { name: 'Pathfinder' };
      const updated = { ...gameSystem, ...dto };
      prisma.gameSystem.update.mockResolvedValue(updated);

      const result = await service.update(gameSystem.id, dto);

      expect(prisma.gameSystem.update).toHaveBeenCalledWith({
        where: { id: gameSystem.id },
        data: dto,
      });
      expect(result).toEqual(updated);
    });
  });

  describe('remove', () => {
    it('deletes the game system matching the id', async () => {
      prisma.gameSystem.delete.mockResolvedValue(gameSystem);

      const result = await service.remove(gameSystem.id);

      expect(prisma.gameSystem.delete).toHaveBeenCalledWith({
        where: { id: gameSystem.id },
      });
      expect(result).toEqual(gameSystem);
    });
  });
});
