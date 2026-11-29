import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  CampaignRole,
  CampaignStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  isRecordNotFoundError,
  isUniqueConstraintError,
} from '../../prisma/prisma-error.util';
import { lockCampaign } from '../campaigns/campaign-lock';
import { CreateCampaignApplicationDto } from './dto/create-campaign-application.dto';
import { UpdateCampaignApplicationStatusDto } from './dto/update-campaign-application-status.dto';

const applicantSelect = {
  applicant: { select: { id: true, pseudo: true, avatarUrl: true } },
};

// Levée au contrôle du statut et quand un update concurrent passe avant (P2025)
const alreadyDecidedError = () =>
  new ConflictException({
    message: 'This application has already been decided',
    code: 'ALREADY_DECIDED',
  });

@Injectable()
export class CampaignApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllInCampaign(campaignId: string, userId: string) {
    const campaign = await this.findCampaignOrThrow(campaignId);

    if (campaign.gameMasterId !== userId) {
      throw new ForbiddenException(
        'Only the game master can see the applications',
      );
    }

    return this.prisma.campaignApplication.findMany({
      where: { campaignId },
      include: applicantSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Candidatures envoyées par l'utilisateur, tous statuts, les plus récentes
  // d'abord : le joueur suit ainsi où en sont ses demandes
  findSentByApplicant(applicantId: string) {
    return this.prisma.campaignApplication.findMany({
      where: { applicantId },
      select: {
        id: true,
        status: true,
        message: true,
        createdAt: true,
        campaign: { select: { id: true, name: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Candidatures en attente sur toutes les campagnes menées par l'utilisateur
  findPendingForGameMaster(gameMasterId: string) {
    return this.prisma.campaignApplication.findMany({
      where: {
        status: ApplicationStatus.PENDING,
        campaign: { gameMasterId },
      },
      include: {
        ...applicantSelect,
        campaign: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(
    campaignId: string,
    createCampaignApplicationDto: CreateCampaignApplicationDto,
    applicantId: string,
  ) {
    const campaign = await this.findCampaignOrThrow(campaignId);

    if (campaign.gameMasterId === applicantId) {
      throw new ForbiddenException(
        'The game master cannot apply to their own campaign',
      );
    }

    const membership = await this.prisma.campaignMembership.findUnique({
      where: { campaignId_userId: { campaignId, userId: applicantId } },
      select: { id: true },
    });

    if (membership) {
      throw new ConflictException({
        message: 'You are already a member of this campaign',
        code: 'ALREADY_MEMBER',
      });
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Statut et places relus sous verrou : une fermeture concurrente par le MJ
        // (qui rejette les candidatures en attente) ne laisse pas passer celle-ci
        const locked = await lockCampaign(tx, campaignId);
        if (!locked) {
          throw new NotFoundException(
            `Campaign with id ${campaignId} not found`,
          );
        }
        if (locked.status !== CampaignStatus.OPEN) {
          throw new ForbiddenException(
            'Applications are only accepted on open campaigns',
          );
        }
        await this.assertNotFull(campaignId, locked.maxPlayers, tx);

        return tx.campaignApplication.create({
          data: {
            message: createCampaignApplicationDto.message,
            campaign: { connect: { id: campaignId } },
            applicant: { connect: { id: applicantId } },
          },
        });
      });
    } catch (error) {
      // @@unique([campaignId, applicantId]) : une seule candidature par campagne
      if (isUniqueConstraintError(error)) {
        throw new ConflictException({
          message: 'You have already applied to this campaign',
          code: 'ALREADY_APPLIED',
        });
      }
      throw error;
    }
  }

  async updateStatus(
    id: string,
    { status }: UpdateCampaignApplicationStatusDto,
    userId: string,
  ) {
    const application = await this.prisma.campaignApplication.findUnique({
      where: { id },
      select: {
        status: true,
        campaignId: true,
        applicantId: true,
        campaign: { select: { gameMasterId: true } },
      },
    });

    if (!application) {
      throw new NotFoundException(`Application with id ${id} not found`);
    }

    if (application.campaign.gameMasterId !== userId) {
      throw new ForbiddenException(
        'Only the game master can accept or reject this application',
      );
    }

    if (application.status !== ApplicationStatus.PENDING) {
      throw alreadyDecidedError();
    }

    const updateArgs = {
      // Filtrer sur PENDING rend la vérification atomique : si une décision concurrente passe avant, l'update échoue en P2025
      where: { id, status: ApplicationStatus.PENDING },
      data: { status },
      include: applicantSelect,
    };

    try {
      if (status === ApplicationStatus.REJECTED) {
        return await this.prisma.campaignApplication.update(updateArgs);
      }

      const { campaignId, applicantId } = application;
      return await this.prisma.$transaction(async (tx) => {
        // Verrou + relecture de maxPlayers : ni une acceptation concurrente ni une
        // baisse de la limite par le MJ ne peuvent faire dépasser les places
        const locked = await lockCampaign(tx, campaignId);
        if (!locked) {
          throw new NotFoundException(
            `Campaign with id ${campaignId} not found`,
          );
        }
        await this.assertNotFull(campaignId, locked.maxPlayers, tx);

        const accepted = await tx.campaignApplication.update(updateArgs);
        await tx.campaignMembership.create({
          data: {
            campaign: { connect: { id: campaignId } },
            user: { connect: { id: applicantId } },
          },
        });
        return accepted;
      });
    } catch (error) {
      throw this.toDecisionError(error);
    }
  }

  // maxPlayers null ou 0 : pas de limite de places
  private async assertNotFull(
    campaignId: string,
    maxPlayers: number | null,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    if (!maxPlayers) return;

    const players = await db.campaignMembership.count({
      where: { campaignId, role: CampaignRole.PLAYER },
    });
    if (players >= maxPlayers) {
      throw new ConflictException({
        message: 'This campaign is already full',
        code: 'CAMPAIGN_FULL',
      });
    }
  }

  private toDecisionError(error: unknown) {
    if (isRecordNotFoundError(error)) {
      return alreadyDecidedError();
    }
    // Le candidat est déjà membre : la contrainte unique de membership tranche
    if (isUniqueConstraintError(error)) {
      return new ConflictException({
        message: 'The applicant is already a member',
        code: 'ALREADY_MEMBER',
      });
    }
    return error;
  }

  private async findCampaignOrThrow(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { status: true, gameMasterId: true, maxPlayers: true },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign with id ${campaignId} not found`);
    }

    return campaign;
  }
}
