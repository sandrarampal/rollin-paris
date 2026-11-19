import { Test, TestingModule } from '@nestjs/testing';
import { GameSystemsService } from './game-systems.service';
import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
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
    tag: { findMany: jest.Mock; createMany: jest.Mock };
  };

  const gameSystem = {
    id: 'gs-1',
    name: 'Dungeons & Dragons',
    description: 'Fantasy TTRPG',
    createdAt: new Date(),
  };
  const tag = { id: 'tag-1', name: 'Fantasy' };
  // Forme renvoyée par Prisma (via la table de jointure)…
  const gameSystemRow = { ...gameSystem, tags: [{ tag }] };
  // …et forme aplatie exposée par le service
  const flatGameSystem = { ...gameSystem, tags: [tag] };
  const withTags = {
    tags: { select: { tag: { select: { id: true, name: true } } } },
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
      tag: { findMany: jest.fn(), createMany: jest.fn() },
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
    it('creates a game system without tags', async () => {
      const dto = {
        name: gameSystem.name,
        description: gameSystem.description,
      };
      prisma.gameSystem.create.mockResolvedValue({ ...gameSystem, tags: [] });

      const result = await service.create(dto);

      expect(prisma.gameSystem.create).toHaveBeenCalledWith({
        data: { ...dto, tags: { create: [] } },
        include: withTags,
      });
      expect(prisma.tag.createMany).not.toHaveBeenCalled();
      expect(prisma.tag.findMany).not.toHaveBeenCalled();
      expect(result).toEqual({ ...gameSystem, tags: [] });
    });

    it('deduplicates tags ignoring case and whitespace, keeping the first spelling', async () => {
      const gothique = { id: 'tag-2', name: 'Gothique' };
      const horreur = { id: 'tag-3', name: 'Horreur' };
      prisma.tag.findMany.mockResolvedValue([horreur, gothique]);
      prisma.gameSystem.create.mockResolvedValue(gameSystemRow);

      const result = await service.create({
        name: gameSystem.name,
        tags: [' Horreur', 'horreur ', 'HORREUR', 'Gothique', '  '],
      });

      expect(prisma.tag.createMany).toHaveBeenCalledWith({
        data: [{ name: 'Horreur' }, { name: 'Gothique' }],
        skipDuplicates: true,
      });
      expect(prisma.tag.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { equals: 'Horreur', mode: 'insensitive' } },
            { name: { equals: 'Gothique', mode: 'insensitive' } },
          ],
        },
      });
      expect(prisma.gameSystem.create).toHaveBeenCalledWith({
        data: {
          name: gameSystem.name,
          tags: {
            create: [
              { tag: { connect: { id: horreur.id } } },
              { tag: { connect: { id: gothique.id } } },
            ],
          },
        },
        include: withTags,
      });
      expect(result).toEqual(flatGameSystem);
    });

    it('reuses an existing tag whatever the case of the input', async () => {
      prisma.tag.findMany.mockResolvedValue([tag]);
      prisma.gameSystem.create.mockResolvedValue(gameSystemRow);

      await service.create({ name: gameSystem.name, tags: ['fantasy'] });

      expect(prisma.gameSystem.create).toHaveBeenCalledWith({
        data: {
          name: gameSystem.name,
          tags: { create: [{ tag: { connect: { id: tag.id } } }] },
        },
        include: withTags,
      });
    });

    it('throws a ConflictException when the name is taken', async () => {
      prisma.gameSystem.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );

      await expect(service.create({ name: gameSystem.name })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('returns all game systems sorted by name, with flat tags', async () => {
      prisma.gameSystem.findMany.mockResolvedValue([gameSystemRow]);

      const result = await service.findAll();

      expect(prisma.gameSystem.findMany).toHaveBeenCalledWith({
        include: withTags,
        orderBy: { name: 'asc' },
      });
      expect(result).toEqual([flatGameSystem]);
    });
  });

  describe('findOne', () => {
    it('returns the game system matching the id, with flat tags', async () => {
      prisma.gameSystem.findUnique.mockResolvedValue(gameSystemRow);

      const result = await service.findOne(gameSystem.id);

      expect(prisma.gameSystem.findUnique).toHaveBeenCalledWith({
        where: { id: gameSystem.id },
        include: withTags,
      });
      expect(result).toEqual(flatGameSystem);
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
      prisma.gameSystem.update.mockResolvedValue({ ...gameSystemRow, ...dto });

      const result = await service.update(gameSystem.id, dto);

      expect(prisma.gameSystem.update).toHaveBeenCalledWith({
        where: { id: gameSystem.id },
        data: dto,
        include: withTags,
      });
      expect(result).toEqual({ ...flatGameSystem, ...dto });
    });

    it('throws a ConflictException when the new name is taken', async () => {
      prisma.gameSystem.update.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );

      await expect(
        service.update(gameSystem.id, { name: 'Pathfinder' }),
      ).rejects.toThrow(ConflictException);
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
