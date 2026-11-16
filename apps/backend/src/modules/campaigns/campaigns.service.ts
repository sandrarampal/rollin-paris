import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CampaignRole, ExperienceLevel, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Campaign } from './campaign.interface';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { FindCampaignsQueryDto } from './dto/find-campaigns-query.dto';

const ACCEPTED_PLAYER = { role: CampaignRole.PLAYER } as const;

const CAMPAIGN_SUMMARY_INCLUDE = {
  gameSystem: { select: { name: true } },
  gameMaster: { select: { pseudo: true } },
  _count: { select: { memberships: { where: ACCEPTED_PLAYER } } },
} satisfies Prisma.CampaignInclude;

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: FindCampaignsQueryDto = {}): Promise<Campaign[]> {
    const { name, gameSystemId, gameSystemName, experienceLevel, status } =
      query;
    const where: Prisma.CampaignWhereInput = {};

    if (name?.trim()) {
      where.name = { contains: name.trim(), mode: 'insensitive' };
    }
    if (gameSystemId) {
      where.gameSystemId = gameSystemId;
    }
    if (gameSystemName?.trim()) {
      where.gameSystem = {
        name: { contains: gameSystemName.trim(), mode: 'insensitive' },
      };
    }
    if (experienceLevel) {
      // Une campagne "tous niveaux" convient à n'importe quel niveau recherché.
      where.experienceLevel = {
        in: [...new Set([experienceLevel, ExperienceLevel.ALL_LEVELS])],
      };
    }
    if (status) {
      where.status = status;
    }

    return this.prisma.campaign.findMany({
      where,
      include: CAMPAIGN_SUMMARY_INCLUDE,
    });
  }

  async findOne(id: string): Promise<Campaign> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        ...CAMPAIGN_SUMMARY_INCLUDE,
        memberships: {
          where: ACCEPTED_PLAYER,
          select: { user: { select: { id: true, pseudo: true } } },
          orderBy: { joinedAt: 'asc' },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign with id ${id} not found`);
    }

    return campaign;
  }

  async create(createCampaignDto: CreateCampaignDto, gameMasterId: string) {
    const gameMaster = await this.prisma.user.findUnique({
      where: { id: gameMasterId },
    });

    if (!gameMaster) {
      throw new NotFoundException(
        `Game Master with id ${gameMasterId} not found`,
      );
    }

    const gameSystem = await this.prisma.gameSystem.findUnique({
      where: { id: createCampaignDto.gameSystemId },
    });

    if (!gameSystem) {
      throw new NotFoundException(
        `Game System with id ${createCampaignDto.gameSystemId} not found`,
      );
    }

    return this.prisma.campaign.create({
      data: { ...createCampaignDto, gameMasterId },
    });
  }

  async update(
    id: string,
    updateCampaignDto: UpdateCampaignDto,
    userId: string,
  ) {
    await this.assertIsGameMaster(id, userId);
    return this.prisma.campaign.update({
      where: { id },
      data: updateCampaignDto,
    });
  }

  async remove(id: string, userId: string) {
    await this.assertIsGameMaster(id, userId);
    return this.prisma.campaign.delete({ where: { id } });
  }

  private async assertIsGameMaster(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { gameMasterId: true },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign with ${campaignId} not found`);
    }

    if (campaign.gameMasterId !== userId) {
      throw new ForbiddenException(
        'Only the game master can modify this campaign',
      );
    }
  }
}
