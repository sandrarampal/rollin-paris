import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CreateCharacterDto } from './dto/create-character.dto';
import { UpdateCharacterDto } from './dto/update-character.dto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CharactersService {
  constructor(private readonly prisma: PrismaService) {}

  create(createCharacterDto: CreateCharacterDto, playerId: string) {
    return this.prisma.character.create({
      data: {
        name: createCharacterDto.name,
        class: createCharacterDto.class,
        race: createCharacterDto.race,
        level: createCharacterDto.level,
        bio: createCharacterDto.bio,
        stats: createCharacterDto.stats,
        campaign: { connect: { id: createCharacterDto.campaignId } },
        player: { connect: { id: playerId } },
      },
    });
  }

  async findAllInCampaign(campaignId: string, userId: string) {
    await this.assertIsCampaignMember(campaignId, userId);
    // Le joueur est inclus pour regrouper les personnages par joueur côté front
    return this.prisma.character.findMany({
      where: { campaignId },
      include: { player: { select: { id: true, pseudo: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string, userId: string) {
    const character = await this.prisma.character.findUnique({
      where: { id },
      include: {
        campaign: { select: { name: true } },
        player: { select: { pseudo: true } },
      },
    });

    if (!character) {
      throw new NotFoundException(`Character with id ${id} not found`);
    }

    await this.assertIsCampaignMember(character.campaignId, userId);
    return character;
  }

  async update(
    id: string,
    updateCharacterDto: UpdateCharacterDto,
    userId: string,
  ) {
    await this.assertIsPlayerOrGameMaster(id, userId);
    return this.prisma.character.update({
      where: { id },
      data: updateCharacterDto,
    });
  }

  async remove(id: string, userId: string) {
    await this.assertIsPlayerOrGameMaster(id, userId);
    return this.prisma.character.delete({ where: { id } });
  }

  private async assertIsPlayerOrGameMaster(
    characterId: string,
    userId: string,
  ) {
    const character = await this.prisma.character.findUnique({
      where: { id: characterId },
      select: {
        playerId: true,
        campaign: { select: { gameMasterId: true } },
      },
    });

    if (!character) {
      throw new NotFoundException(`Character with id ${characterId} not found`);
    }

    if (
      character.playerId !== userId &&
      character.campaign.gameMasterId !== userId
    ) {
      throw new ForbiddenException(
        'Only the player or the game master can modify this character',
      );
    }
  }

  // Le GM n'a pas forcément de membership : on l'autorise via gameMasterId
  private async assertIsCampaignMember(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: {
        gameMasterId: true,
        memberships: { where: { userId }, select: { id: true } },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign with id ${campaignId} not found`);
    }

    if (campaign.gameMasterId !== userId && campaign.memberships.length === 0) {
      throw new ForbiddenException(
        'Only campaign members can see its characters',
      );
    }
  }
}
