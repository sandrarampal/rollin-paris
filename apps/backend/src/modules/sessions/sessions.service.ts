import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CampaignRole,
  ParticipationStatus,
  Prisma,
  SessionParticipantRole,
  SessionStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { coversRange, overlapsWhere, TimeRange } from '../locations/time-range';
import { CreateSessionDto } from './dto/create-session.dto';
import { lockLocation } from './location-lock';

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSessionDto, gameMasterId: string) {
    const { startsAt, endsAt, locationId, campaignId } = dto;

    if (endsAt <= startsAt) {
      throw new BadRequestException('endsAt must be after startsAt');
    }
    if (startsAt <= new Date()) {
      throw new BadRequestException('A session must start in the future');
    }

    const { gameSystemId, maxPlayers } = await this.resolveContext(
      dto,
      gameMasterId,
    );

    return this.prisma.$transaction(async (tx) => {
      await this.assertLocationBookable(tx, locationId, { startsAt, endsAt });

      // Joueurs de la campagne lus dans la transaction, au plus près de l'écriture
      const players = campaignId
        ? await tx.campaignMembership.findMany({
            where: {
              campaignId,
              role: CampaignRole.PLAYER,
              userId: { not: gameMasterId },
            },
            select: { userId: true },
          })
        : [];

      return tx.session.create({
        data: {
          title: dto.title,
          theme: dto.theme,
          startsAt,
          endsAt,
          maxPlayers,
          status: dto.status,
          locationNote: dto.locationNote,
          locationId,
          campaignId,
          gameSystemId,
          gameMasterId,
          // Le MJ fait partie de la séance dès sa création ; les joueurs de la
          // campagne y sont inscrits en attente de leur confirmation
          participants: {
            create: [
              {
                userId: gameMasterId,
                role: SessionParticipantRole.GAME_MASTER,
                status: ParticipationStatus.CONFIRMED,
              },
              ...players.map(({ userId }) => ({
                userId,
                role: SessionParticipantRole.PLAYER,
                status: ParticipationStatus.PENDING,
              })),
            ],
          },
        },
      });
    });
  }

  // Créneau et réservations relus sous verrou du lieu : une réservation
  // concurrente ne peut pas prendre la même plage entre nos vérifications.
  private async assertLocationBookable(
    tx: Prisma.TransactionClient,
    locationId: string,
    range: TimeRange,
  ): Promise<void> {
    if (!(await lockLocation(tx, locationId))) {
      throw new NotFoundException({
        message: `Location with id ${locationId} not found`,
        code: 'LOCATION_NOT_FOUND',
      });
    }

    const slots = await tx.locationAvailability.findMany({
      where: { locationId, ...overlapsWhere(range) },
      select: { startsAt: true, endsAt: true },
      orderBy: { startsAt: 'asc' },
    });
    if (!coversRange(slots, range)) {
      throw new ConflictException({
        message: 'The location is not available for this time range',
        code: 'OUTSIDE_LOCATION_AVAILABILITY',
      });
    }

    // Toute séance non annulée (brouillon compris) bloque sa plage
    const clash = await tx.session.findFirst({
      where: {
        locationId,
        status: { not: SessionStatus.CANCELLED },
        ...overlapsWhere(range),
      },
      select: { id: true },
    });
    if (clash) {
      throw new ConflictException({
        message: 'The location is already booked for this time range',
        code: 'LOCATION_ALREADY_BOOKED',
      });
    }
  }

  // One-shot : le système de jeu fourni doit exister.
  // Séance de campagne : seul le MJ de la campagne la crée, avec le système de la
  // campagne et, sauf valeur fournie, sa limite de joueurs.
  private async resolveContext(
    dto: CreateSessionDto,
    gameMasterId: string,
  ): Promise<{ gameSystemId: string; maxPlayers?: number | null }> {
    if (!dto.campaignId) {
      const { gameSystemId } = dto;
      // Déjà exigé par le DTO, revérifié pour les appels hors ValidationPipe
      if (!gameSystemId) {
        throw new BadRequestException(
          'gameSystemId is required for a one-shot',
        );
      }
      const gameSystem = await this.prisma.gameSystem.findUnique({
        where: { id: gameSystemId },
        select: { id: true },
      });
      if (!gameSystem) {
        throw new NotFoundException({
          message: `Game System with id ${gameSystemId} not found`,
          code: 'GAME_SYSTEM_NOT_FOUND',
        });
      }
      return { gameSystemId, maxPlayers: dto.maxPlayers };
    }

    const campaign = await this.prisma.campaign.findUnique({
      where: { id: dto.campaignId },
      select: { gameMasterId: true, gameSystemId: true, maxPlayers: true },
    });
    if (!campaign) {
      throw new NotFoundException({
        message: `Campaign with id ${dto.campaignId} not found`,
        code: 'CAMPAIGN_NOT_FOUND',
      });
    }
    if (campaign.gameMasterId !== gameMasterId) {
      throw new ForbiddenException(
        'Only the game master of the campaign can schedule its sessions',
      );
    }
    if (dto.gameSystemId && dto.gameSystemId !== campaign.gameSystemId) {
      throw new BadRequestException(
        'gameSystemId must match the game system of the campaign',
      );
    }
    return {
      gameSystemId: campaign.gameSystemId,
      maxPlayers: dto.maxPlayers ?? campaign.maxPlayers,
    };
  }
}
