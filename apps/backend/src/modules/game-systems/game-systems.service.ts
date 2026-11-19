import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { isUniqueConstraintError } from '../../prisma/prisma-error.util';
import { CreateGameSystemDto } from './dto/create-game-system.dto';
import { UpdateGameSystemDto } from './dto/update-game-system.dto';

const WITH_TAGS = {
  tags: { select: { tag: { select: { id: true, name: true } } } },
} as const satisfies Prisma.GameSystemInclude;

type GameSystemWithTagLinks = Prisma.GameSystemGetPayload<{
  include: typeof WITH_TAGS;
}>;

// Expose les tags sans la table de jointure : tags: { id, name }[]
function flattenTags({ tags, ...gameSystem }: GameSystemWithTagLinks) {
  return { ...gameSystem, tags: tags.map(({ tag }) => tag) };
}

// name est la seule contrainte unique de game_systems
function throwNameConflict(error: unknown, name?: string): never {
  if (isUniqueConstraintError(error)) {
    throw new ConflictException(`A game system named ${name} already exists`);
  }
  throw error;
}

@Injectable()
export class GameSystemsService {
  constructor(private readonly prisma: PrismaService) {}

  async create({ tags = [], ...data }: CreateGameSystemDto) {
    const tagLinks = await this.toTagLinks(tags);
    try {
      const created = await this.prisma.gameSystem.create({
        data: { ...data, tags: { create: tagLinks } },
        include: WITH_TAGS,
      });
      return flattenTags(created);
    } catch (error) {
      throwNameConflict(error, data.name);
    }
  }

  async findAll() {
    const gameSystems = await this.prisma.gameSystem.findMany({
      include: WITH_TAGS,
      orderBy: { name: 'asc' },
    });
    return gameSystems.map(flattenTags);
  }

  async findOne(id: string) {
    const gameSystem = await this.prisma.gameSystem.findUnique({
      where: { id },
      include: WITH_TAGS,
    });
    return gameSystem && flattenTags(gameSystem);
  }

  async update(id: string, updateGameSystemDto: UpdateGameSystemDto) {
    try {
      const updated = await this.prisma.gameSystem.update({
        where: { id },
        data: updateGameSystemDto,
        include: WITH_TAGS,
      });
      return flattenTags(updated);
    } catch (error) {
      throwNameConflict(error, updateGameSystemDto.name);
    }
  }

  remove(id: string) {
    return this.prisma.gameSystem.delete({ where: { id } });
  }

  // Tags insensibles à la casse : « fantasy » réutilise le tag « Fantasy »
  // existant ; un tag nouveau garde la première orthographe saisie.
  private async toTagLinks(tags: string[]) {
    const byKey = new Map<string, string>();
    for (const name of tags.map((tag) => tag.trim()).filter(Boolean)) {
      // Dédoublonne : deux fois le même tag violerait la clé composite
      if (!byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name);
    }
    if (byKey.size === 0) return [];

    const existing = await this.prisma.tag.findMany({
      where: {
        OR: [...byKey.values()].map((name) => ({
          name: { equals: name, mode: 'insensitive' as const },
        })),
      },
    });
    const existingByKey = new Map(
      existing.map((tag) => [tag.name.toLowerCase(), tag]),
    );

    return [...byKey].map(([key, name]) => {
      const tag = existingByKey.get(key);
      return {
        tag: tag ? { connect: { id: tag.id } } : { create: { name } },
      };
    });
  }
}
