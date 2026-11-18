import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { CampaignRole, CampaignStatus } from '@prisma/client';
import { CreateCharacterDto } from './dto/create-character.dto';
import { UpdateCharacterDto } from './dto/update-character.dto';
import { PrismaService } from '../../prisma/prisma.service';

// Une campagne terminée est figée : ses personnages ne bougent plus
const campaignCompletedError = () =>
  new ConflictException({
    message: 'Characters of a completed campaign cannot be modified',
    code: 'CAMPAIGN_COMPLETED',
  });

@Injectable()
export class CharactersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createCharacterDto: CreateCharacterDto, playerId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: createCharacterDto.campaignId },
      select: {
        status: true,
        memberships: {
          where: { userId: playerId, role: CampaignRole.PLAYER },
          select: { id: true },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(
        `Campaign with id ${createCharacterDto.campaignId} not found`,
      );
    }
    // Le MJ (membership GAME_MASTER ou aucune) ne crée pas de personnage
    if (campaign.memberships.length === 0) {
      throw new ForbiddenException(
        'Only campaign players can create a character',
      );
    }
    if (campaign.status === CampaignStatus.COMPLETED) {
      throw campaignCompletedError();
    }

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
        campaign: { select: { gameMasterId: true, status: true } },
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

    if (character.campaign.status === CampaignStatus.COMPLETED) {
      throw campaignCompletedError();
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
