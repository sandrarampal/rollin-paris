import {
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  CampaignRole,
  CampaignStatus,
  ExperienceLevel,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Campaign } from './campaign.interface';
import { lockCampaign } from './campaign-lock';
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

  // Campagnes menées ou rejointes ; par défaut celles qui ne sont pas terminées
  async findMine(userId: string, status?: CampaignStatus) {
    const campaigns = await this.prisma.campaign.findMany({
      where: {
        OR: [{ gameMasterId: userId }, { memberships: { some: { userId } } }],
        status: status ?? { not: CampaignStatus.COMPLETED },
      },
      include: CAMPAIGN_SUMMARY_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });

    return campaigns.map((campaign) => ({
      ...campaign,
      myRole:
        campaign.gameMasterId === userId
          ? CampaignRole.GAME_MASTER
          : CampaignRole.PLAYER,
    }));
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

    await this.assertGameSystemExists(createCampaignDto.gameSystemId);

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

    const { gameSystemId, maxPlayers, status } = updateCampaignDto;
    if (gameSystemId) {
      await this.assertGameSystemExists(gameSystemId);
    }

    const stopsRecruiting = !!status && status !== CampaignStatus.OPEN;

    return this.prisma.$transaction(async (tx) => {
      // Verrou sur la campagne, pris aussi par les candidatures et acceptations :
      // elles attendent ce commit puis relisent la nouvelle limite / le nouveau statut
      if (maxPlayers != null || stopsRecruiting) {
        await lockCampaign(tx, id);
      }

      if (maxPlayers != null) {
        const players = await tx.campaignMembership.count({
          where: { campaignId: id, ...ACCEPTED_PLAYER },
        });
        if (players > maxPlayers) {
          throw new ConflictException({
            message: `The campaign already has ${players} players`,
            code: 'MAX_PLAYERS_BELOW_MEMBERS',
          });
        }
      }

      // Une campagne qui ne recrute plus rejette les candidatures en attente
      if (stopsRecruiting) {
        await tx.campaignApplication.updateMany({
          where: { campaignId: id, status: ApplicationStatus.PENDING },
          data: { status: ApplicationStatus.REJECTED },
        });
      }

      return tx.campaign.update({ where: { id }, data: updateCampaignDto });
    });
  }

  async removeMember(campaignId: string, memberId: string, userId: string) {
    await this.assertIsGameMaster(campaignId, userId);

    await this.prisma.$transaction(async (tx) => {
      // deleteMany + count plutôt que lecture puis delete : un retrait concurrent
      // (double clic, deux onglets) donne un 404 au lieu d'un P2025 non géré
      const { count } = await tx.campaignMembership.deleteMany({
        where: { campaignId, userId: memberId, role: CampaignRole.PLAYER },
      });
      if (count === 0) {
        throw new NotFoundException(
          `Player with id ${memberId} not found in this campaign`,
        );
      }

      // Sa candidature passe à refusée : elle ne s'affiche plus comme acceptée et il ne peut pas recandidater
      await tx.campaignApplication.updateMany({
        where: { campaignId, applicantId: memberId },
        data: { status: ApplicationStatus.REJECTED },
      });

      // Désinscrit des séances à venir de la campagne ; les séances passées et ses personnages sont conservés
      await tx.sessionParticipant.deleteMany({
        where: {
          userId: memberId,
          session: { campaignId, startsAt: { gte: new Date() } },
        },
      });
    });
  }

  async remove(id: string, userId: string) {
    await this.assertIsGameMaster(id, userId);

    // Doublonne les cascades du schéma, gardé explicite : on nettoie les dépendances avant la campagne.
    // Les sessions peuvent exister sans campagne : elles sont seulement détachées.
    const [, , , , deleted] = await this.prisma.$transaction([
      this.prisma.campaignApplication.deleteMany({ where: { campaignId: id } }),
      this.prisma.campaignMembership.deleteMany({ where: { campaignId: id } }),
      this.prisma.character.deleteMany({ where: { campaignId: id } }),
      this.prisma.session.updateMany({
        where: { campaignId: id },
        data: { campaignId: null },
      }),
      this.prisma.campaign.delete({ where: { id } }),
    ]);
    return deleted;
  }

  private async assertGameSystemExists(gameSystemId: string) {
    const gameSystem = await this.prisma.gameSystem.findUnique({
      where: { id: gameSystemId },
    });

    if (!gameSystem) {
      // Code métier : le front distingue ce 404 de celui d'une campagne introuvable
      throw new NotFoundException({
        message: `Game System with id ${gameSystemId} not found`,
        code: 'GAME_SYSTEM_NOT_FOUND',
      });
    }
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
