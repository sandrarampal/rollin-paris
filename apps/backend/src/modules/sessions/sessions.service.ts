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
import { FindSessionsQueryDto } from './dto/find-sessions-query.dto';
import { lockLocation } from './location-lock';
import {
  ACTIVE_STATUSES,
  isActive,
  participationOf,
  seatsOf,
} from './session-view';

const ACTIVE_PARTICIPATION = {
  status: { in: [...ACTIVE_STATUSES] },
} satisfies Prisma.SessionParticipantWhereInput;

const SESSION_SUMMARY_INCLUDE = {
  gameSystem: { select: { id: true, name: true } },
  location: { select: { id: true, name: true, city: true } },
  gameMaster: { select: { id: true, pseudo: true } },
  campaign: { select: { id: true, name: true } },
} satisfies Prisma.SessionInclude;

// Participants actifs (pour les places) + la ligne de l'utilisateur, même s'il
// a décliné ou annulé (pour lui afficher son statut)
const participantsFor = (userId: string) =>
  ({
    where: { OR: [ACTIVE_PARTICIPATION, { userId }] },
    orderBy: { joinedAt: 'asc' },
  }) satisfies Prisma.Session$participantsArgs;

// Un brouillon n'est visible que par son MJ
const visibleTo = (userId: string): Prisma.SessionWhereInput => ({
  OR: [{ status: { not: SessionStatus.DRAFT } }, { gameMasterId: userId }],
});

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: FindSessionsQueryDto, userId: string) {
    const {
      from = new Date(),
      to,
      status,
      participating,
      take = 20,
      skip = 0,
    } = query;
    if (to && to <= from) {
      throw new BadRequestException('to must be after from');
    }

    const where: Prisma.SessionWhereInput = {
      AND: [
        visibleTo(userId),
        {
          // Séances qui chevauchent [from, to] : celles en cours restent listées
          endsAt: { gt: from },
          ...(to && { startsAt: { lt: to } }),
          status: status ?? { not: SessionStatus.CANCELLED },
          campaignId: query.campaignId,
          locationId: query.locationId,
          gameSystemId: query.gameSystemId,
        },
        participating
          ? {
              OR: [
                { gameMasterId: userId },
                { participants: { some: { userId, ...ACTIVE_PARTICIPATION } } },
              ],
            }
          : {},
      ],
    };

    const [sessions, total] = await Promise.all([
      this.prisma.session.findMany({
        where,
        include: {
          ...SESSION_SUMMARY_INCLUDE,
          participants: {
            ...participantsFor(userId),
            select: { userId: true, role: true, status: true },
          },
        },
        // id en second critère : un ordre stable d'une page à l'autre
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        take,
        skip,
      }),
      this.prisma.session.count({ where }),
    ]);

    // Les participants servent aux compteurs, la liste ne les expose pas
    const items = sessions.map(({ participants, ...session }) => ({
      ...session,
      seats: seatsOf(session.maxPlayers, participants),
      myParticipation: participationOf(participants, userId),
    }));

    return { items, total, take, skip };
  }

  async findOne(id: string, userId: string) {
    const session = await this.prisma.session.findFirst({
      where: { id, ...visibleTo(userId) },
      include: {
        ...SESSION_SUMMARY_INCLUDE,
        location: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
            postalCode: true,
          },
        },
        participants: {
          ...participantsFor(userId),
          select: {
            userId: true,
            role: true,
            status: true,
            user: { select: { id: true, pseudo: true, avatarUrl: true } },
          },
        },
      },
    });

    // Brouillon d'un autre MJ : 404 plutôt que 403, pour ne pas révéler qu'il existe
    if (!session) {
      throw new NotFoundException(`Session with id ${id} not found`);
    }

    const { participants, ...rest } = session;
    return {
      ...rest,
      seats: seatsOf(session.maxPlayers, participants),
      myParticipation: participationOf(participants, userId),
      participants: participants
        .filter(isActive)
        .map(({ role, status, user }) => ({ role, status, user })),
    };
  }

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
