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
import { UpdateSessionDto } from './dto/update-session.dto';
import { RespondParticipationDto } from './dto/respond-participation.dto';
import { lockLocation } from './location-lock';
import { LockedSession, lockSession } from './session-lock';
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
// a décliné ou annulé (pour lui afficher son statut), + d'éventuelles lignes en plus
const participantsFor = (
  userId: string,
  ...extra: Prisma.SessionParticipantWhereInput[]
) =>
  ({
    where: { OR: [ACTIVE_PARTICIPATION, { userId }, ...extra] },
    orderBy: { joinedAt: 'asc' },
  }) satisfies Prisma.Session$participantsArgs;

const confirmedPlayersOf = (sessionId: string) =>
  ({
    sessionId,
    role: SessionParticipantRole.PLAYER,
    status: ParticipationStatus.CONFIRMED,
  }) satisfies Prisma.SessionParticipantWhereInput;

// Changements de statut permis au MJ. Record complet : un nouveau statut doit
// déclarer ses transitions ; aucune transition = séance figée.
const STATUS_TRANSITIONS: Record<SessionStatus, readonly SessionStatus[]> = {
  [SessionStatus.DRAFT]: [SessionStatus.PUBLISHED, SessionStatus.CANCELLED],
  [SessionStatus.PUBLISHED]: [SessionStatus.CANCELLED],
  [SessionStatus.CANCELLED]: [],
  [SessionStatus.COMPLETED]: [],
};

const assertTransition = (from: SessionStatus, to: SessionStatus) => {
  if (from !== to && !STATUS_TRANSITIONS[from].includes(to)) {
    throw new ConflictException({
      message: `A ${from.toLowerCase()} session cannot become ${to.toLowerCase()}`,
      code: 'INVALID_STATUS_TRANSITION',
    });
  }
};

// Une séance de campagne joue toujours le système de la campagne
const assertCampaignGameSystem = (
  gameSystemId: string,
  campaignGameSystemId: string,
) => {
  if (gameSystemId !== campaignGameSystemId) {
    throw new BadRequestException(
      'gameSystemId must match the game system of the campaign',
    );
  }
};

const assertValidRange = ({ startsAt, endsAt }: TimeRange) => {
  if (endsAt <= startsAt) {
    throw new BadRequestException('endsAt must be after startsAt');
  }
  if (startsAt <= new Date()) {
    throw new BadRequestException('A session must start in the future');
  }
};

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
      startsFrom,
      status,
      participating,
      participationStatus,
      oneShot,
      take = 20,
      skip = 0,
    } = query;
    if (to && to <= from) {
      throw new BadRequestException('to must be after from');
    }
    if (to && startsFrom && to <= startsFrom) {
      throw new BadRequestException('to must be after startsFrom');
    }
    // Un one-shot n'a pas de campagne : la combinaison ne renverrait jamais rien
    if (oneShot && query.campaignId) {
      throw new BadRequestException('oneShot=true excludes campaignId');
    }

    const where: Prisma.SessionWhereInput = {
      AND: [
        visibleTo(userId),
        {
          // Séances qui chevauchent [from, to] : celles en cours restent listées
          endsAt: { gt: from },
          ...((to || startsFrom) && {
            startsAt: {
              ...(startsFrom && { gte: startsFrom }),
              ...(to && { lt: to }),
            },
          }),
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
        participationStatus
          ? {
              participants: {
                some: { userId, status: participationStatus },
              },
            }
          : {},
        oneShot === undefined
          ? {}
          : { campaignId: oneShot ? null : { not: null } },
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
          // En plus : les joueurs retirés, que seul le MJ voit pour les réintégrer
          ...participantsFor(userId, {
            status: ParticipationStatus.REMOVED,
            session: { gameMasterId: userId },
          }),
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
    const isGameMaster = session.gameMasterId === userId;
    return {
      ...rest,
      seats: seatsOf(session.maxPlayers, participants),
      myParticipation: participationOf(participants, userId),
      participants: participants
        .filter(
          (p) =>
            isActive(p) ||
            (isGameMaster && p.status === ParticipationStatus.REMOVED),
        )
        .map(({ role, status, user }) => ({ role, status, user })),
    };
  }

  async create(dto: CreateSessionDto, gameMasterId: string) {
    const { startsAt, endsAt, locationId, campaignId } = dto;
    assertValidRange({ startsAt, endsAt });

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

  async update(id: string, dto: UpdateSessionDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.lockModifiable(tx, id, userId);

      assertTransition(current.status, dto.status ?? current.status);

      const range: TimeRange = {
        startsAt: dto.startsAt ?? current.startsAt,
        endsAt: dto.endsAt ?? current.endsAt,
      };
      assertValidRange(range);

      if (dto.gameSystemId) {
        await this.assertGameSystemUpdatable(tx, dto.gameSystemId, current);
      }

      const locationId = dto.locationId ?? current.locationId;
      const moved =
        locationId !== current.locationId ||
        range.startsAt.getTime() !== current.startsAt.getTime() ||
        range.endsAt.getTime() !== current.endsAt.getTime();

      if (moved) {
        // Nouvelle plage ou nouveau lieu : on revérifie la réservation, puis les
        // joueurs confirmés repassent en attente pour valider le nouvel horaire
        await this.assertLocationBookable(tx, locationId, range, id);
        await tx.sessionParticipant.updateMany({
          where: confirmedPlayersOf(id),
          data: { status: ParticipationStatus.PENDING },
        });
      } else if (dto.maxPlayers != null) {
        // Inutile après un déplacement : plus aucun joueur n'y est confirmé
        await this.assertMaxPlayersFits(tx, id, dto.maxPlayers);
      }

      return tx.session.update({
        where: { id },
        data: {
          title: dto.title,
          theme: dto.theme,
          startsAt: dto.startsAt,
          endsAt: dto.endsAt,
          maxPlayers: dto.maxPlayers,
          status: dto.status,
          locationNote: dto.locationNote,
          locationId: dto.locationId,
          gameSystemId: dto.gameSystemId,
        },
      });
    });
  }

  // Annule la séance : sa plage est libérée et les participations des joueurs
  // (en attente ou confirmées) sont annulées ; le MJ garde la sienne.
  async cancel(id: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.lockModifiable(tx, id, userId);
      assertTransition(current.status, SessionStatus.CANCELLED);

      await tx.sessionParticipant.updateMany({
        where: {
          sessionId: id,
          role: SessionParticipantRole.PLAYER,
          ...ACTIVE_PARTICIPATION,
        },
        data: { status: ParticipationStatus.CANCELLED },
      });

      return tx.session.update({
        where: { id },
        data: { status: SessionStatus.CANCELLED },
      });
    });
  }

  // Réponse d'un joueur : il confirme (rejoint) ou décline la séance.
  // One-shot publié : ouvert à tous dans la limite des places.
  // Séance de campagne : réservée aux joueurs de la campagne et aux invités du MJ.
  async respond(id: string, dto: RespondParticipationDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const session = await this.lockJoinable(tx, id, userId);

      const where = { sessionId_userId: { sessionId: id, userId } };
      const select = { role: true, status: true } as const;
      const existing = await tx.sessionParticipant.findUnique({
        where,
        select,
      });
      // Retiré par le MJ : le joueur ne peut pas revenir de lui-même
      if (existing?.status === ParticipationStatus.REMOVED) {
        throw new ForbiddenException({
          message: 'You have been removed from this session',
          code: 'REMOVED_FROM_SESSION',
        });
      }

      // Même réponse qu'avant (double clic) : rien à faire
      if (existing?.status === dto.status) {
        return existing;
      }

      // Une participation existante vaut invitation (par le MJ, ou à la création
      // pour les joueurs de la campagne) ; un joueur retiré de la campagne perd
      // les siennes (voir CampaignsService.removeMember)
      if (!existing) {
        await this.assertCanJoin(tx, session, userId, dto.status);
      }

      if (
        dto.status === ParticipationStatus.CONFIRMED &&
        session.maxPlayers != null
      ) {
        await this.assertSeatAvailable(tx, id, session.maxPlayers);
      }

      return tx.sessionParticipant.upsert({
        where,
        create: {
          sessionId: id,
          userId,
          role: SessionParticipantRole.PLAYER,
          status: dto.status,
        },
        update: { status: dto.status },
        select,
      });
    });
  }

  // Invitation d'un joueur par le MJ : il est inscrit en attente et peut alors
  // confirmer, même s'il ne fait pas partie de la campagne de la séance.
  // Un joueur qui a décliné ou annulé peut être réinvité, pas un joueur retiré
  async inviteParticipant(id: string, playerId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockModifiable(tx, id, userId);

      const player = await tx.user.findUnique({
        where: { id: playerId },
        select: { id: true },
      });
      if (!player) {
        throw new NotFoundException({
          message: `User with id ${playerId} not found`,
          code: 'USER_NOT_FOUND',
        });
      }

      const where = { sessionId_userId: { sessionId: id, userId: playerId } };
      const select = { role: true, status: true } as const;
      const existing = await tx.sessionParticipant.findUnique({
        where,
        select,
      });
      // Couvre aussi le MJ, toujours confirmé
      if (existing && isActive(existing)) {
        throw new ConflictException({
          message: 'This user already takes part in the session',
          code: 'ALREADY_PARTICIPANT',
        });
      }
      // Un joueur retiré revient par la réintégration (reinstateParticipant),
      // seule voie qui fait sortir une participation de REMOVED
      if (existing?.status === ParticipationStatus.REMOVED) {
        throw new ConflictException({
          message: 'This player was removed, reinstate them instead',
          code: 'PLAYER_REMOVED',
        });
      }

      return tx.sessionParticipant.upsert({
        where,
        create: {
          sessionId: id,
          userId: playerId,
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.PENDING,
        },
        update: { status: ParticipationStatus.PENDING },
        select,
      });
    });
  }

  // Retrait d'un joueur actif par le MJ : sa participation passe à REMOVED, ce
  // qui libère sa place et l'empêche de revenir (voir respond).
  async removeParticipant(id: string, playerId: string, userId: string) {
    await this.prisma.$transaction(async (tx) => {
      await this.lockModifiable(tx, id, userId);

      if (playerId === userId) {
        throw new ConflictException({
          message: 'The game master always takes part in the session',
          code: 'GAME_MASTER_PARTICIPATION',
        });
      }

      // updateMany + count : un retrait concurrent (double clic) donne un 404
      // au lieu d'une erreur Prisma
      const { count } = await tx.sessionParticipant.updateMany({
        where: {
          sessionId: id,
          userId: playerId,
          role: SessionParticipantRole.PLAYER,
          ...ACTIVE_PARTICIPATION,
        },
        data: { status: ParticipationStatus.REMOVED },
      });
      if (count === 0) {
        throw new NotFoundException({
          message: `Player with id ${playerId} not found in this session`,
          code: 'PARTICIPANT_NOT_FOUND',
        });
      }
    });
  }

  // Suppression définitive, réservée aux brouillons : jamais publiés, ils n'ont
  // été vus par aucun joueur. Une séance publiée s'annule (POST /cancel) pour
  // que ses participants gardent la trace de l'annulation.
  async remove(id: string, userId: string) {
    await this.prisma.$transaction(async (tx) => {
      // Statut relu sous verrou : une publication concurrente n'est pas supprimée
      const current = await this.lockOwned(tx, id, userId);
      if (current.status !== SessionStatus.DRAFT) {
        throw new ConflictException({
          message: 'Only a draft can be deleted, cancel the session instead',
          code: 'SESSION_NOT_DRAFT',
        });
      }

      // Pas de cascade en base : la participation du MJ part avant la séance
      await tx.sessionParticipant.deleteMany({ where: { sessionId: id } });
      await tx.session.delete({ where: { id } });
    });
  }

  // Réintégration par le MJ d'un joueur retiré : il repasse en attente et doit
  // reconfirmer, la limite de places étant alors vérifiée (voir respond).
  async reinstateParticipant(id: string, playerId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockModifiable(tx, id, userId);

      const { count } = await tx.sessionParticipant.updateMany({
        where: {
          sessionId: id,
          userId: playerId,
          role: SessionParticipantRole.PLAYER,
          status: ParticipationStatus.REMOVED,
        },
        data: { status: ParticipationStatus.PENDING },
      });
      if (count === 0) {
        throw new NotFoundException({
          message: `No removed player with id ${playerId} in this session`,
          code: 'REMOVED_PARTICIPANT_NOT_FOUND',
        });
      }

      return {
        role: SessionParticipantRole.PLAYER,
        status: ParticipationStatus.PENDING,
      };
    });
  }

  // Verrouille la séance et vérifie qu'un joueur peut encore y répondre.
  // Places et statut relus sous verrou : deux confirmations simultanées pour
  // la dernière place, ou une baisse de maxPlayers, ne peuvent pas la dépasser
  private async lockJoinable(
    tx: Prisma.TransactionClient,
    id: string,
    userId: string,
  ): Promise<LockedSession> {
    const session = await lockSession(tx, id);
    if (!session) {
      throw new NotFoundException(`Session with id ${id} not found`);
    }
    if (session.gameMasterId === userId) {
      throw new ConflictException({
        message: 'The game master always takes part in the session',
        code: 'GAME_MASTER_PARTICIPATION',
      });
    }
    // Brouillon : 404 comme en lecture, pour ne pas révéler qu'il existe
    if (session.status === SessionStatus.DRAFT) {
      throw new NotFoundException(`Session with id ${id} not found`);
    }
    if (session.status !== SessionStatus.PUBLISHED) {
      throw new ConflictException({
        message: `A ${session.status.toLowerCase()} session cannot be joined`,
        code: 'SESSION_CLOSED',
      });
    }
    if (session.startsAt <= new Date()) {
      throw new ConflictException({
        message: 'A session that has started cannot be joined',
        code: 'SESSION_ALREADY_STARTED',
      });
    }
    return session;
  }

  // Sans invitation, seul un joueur de la campagne peut rejoindre une séance de campagne, et on
  // ne décline pas un one-shot qu'on n'a pas rejoint
  private async assertCanJoin(
    tx: Prisma.TransactionClient,
    session: { campaignId: string | null },
    userId: string,
    status: ParticipationStatus,
  ) {
    if (session.campaignId) {
      const member = await tx.campaignMembership.findFirst({
        where: {
          campaignId: session.campaignId,
          userId,
          role: CampaignRole.PLAYER,
        },
        select: { id: true },
      });
      if (!member) {
        throw new ForbiddenException({
          message: 'Only the players of the campaign can join its sessions',
          code: 'NOT_A_CAMPAIGN_PLAYER',
        });
      }
    } else if (status === ParticipationStatus.DECLINED) {
      throw new NotFoundException({
        message: 'You do not take part in this session',
        code: 'PARTICIPATION_NOT_FOUND',
      });
    }
  }

  private countConfirmedPlayers(
    tx: Prisma.TransactionClient,
    sessionId: string,
  ) {
    return tx.sessionParticipant.count({
      where: confirmedPlayersOf(sessionId),
    });
  }

  private async assertSeatAvailable(
    tx: Prisma.TransactionClient,
    sessionId: string,
    maxPlayers: number,
  ) {
    const confirmed = await this.countConfirmedPlayers(tx, sessionId);
    if (confirmed >= maxPlayers) {
      throw new ConflictException({
        message: 'The session is full',
        code: 'SESSION_FULL',
      });
    }
  }

  // Verrouille la séance et vérifie que l'utilisateur en est le MJ.
  private async lockOwned(
    tx: Prisma.TransactionClient,
    id: string,
    userId: string,
  ): Promise<LockedSession> {
    const current = await lockSession(tx, id);
    // Brouillon d'un autre MJ : 404 comme en lecture, pour ne pas révéler qu'il existe
    if (
      !current ||
      (current.status === SessionStatus.DRAFT &&
        current.gameMasterId !== userId)
    ) {
      throw new NotFoundException(`Session with id ${id} not found`);
    }
    if (current.gameMasterId !== userId) {
      throw new ForbiddenException(
        'Only the game master can manage this session',
      );
    }
    return current;
  }

  // Verrouille la séance et vérifie que l'utilisateur peut encore la modifier.
  // L'état renvoyé est celui du dernier commit : toute décision s'y fonde.
  private async lockModifiable(
    tx: Prisma.TransactionClient,
    id: string,
    userId: string,
  ): Promise<LockedSession> {
    const current = await this.lockOwned(tx, id, userId);
    if (STATUS_TRANSITIONS[current.status].length === 0) {
      throw new ConflictException({
        message: `A ${current.status.toLowerCase()} session cannot be modified`,
        code: 'SESSION_CLOSED',
      });
    }
    if (current.startsAt <= new Date()) {
      throw new ConflictException({
        message: 'A session that has started cannot be modified',
        code: 'SESSION_ALREADY_STARTED',
      });
    }
    return current;
  }

  private async assertMaxPlayersFits(
    tx: Prisma.TransactionClient,
    sessionId: string,
    maxPlayers: number,
  ) {
    const confirmed = await this.countConfirmedPlayers(tx, sessionId);
    if (confirmed > maxPlayers) {
      throw new ConflictException({
        message: `The session already has ${confirmed} confirmed players`,
        code: 'MAX_PLAYERS_BELOW_CONFIRMED',
      });
    }
  }

  // Une séance de campagne garde le système de la campagne ; un one-shot peut en changer
  private async assertGameSystemUpdatable(
    tx: Prisma.TransactionClient,
    gameSystemId: string,
    session: { campaignId: string | null },
  ) {
    if (session.campaignId) {
      const campaign = await tx.campaign.findUnique({
        where: { id: session.campaignId },
        select: { gameSystemId: true },
      });
      if (campaign) {
        assertCampaignGameSystem(gameSystemId, campaign.gameSystemId);
      }
      return;
    }
    await this.assertGameSystemExists(tx, gameSystemId);
  }

  // `db` : le client hors transaction ou celui d'une transaction en cours
  private async assertGameSystemExists(
    db: Prisma.TransactionClient,
    gameSystemId: string,
  ) {
    const gameSystem = await db.gameSystem.findUnique({
      where: { id: gameSystemId },
      select: { id: true },
    });
    if (!gameSystem) {
      throw new NotFoundException({
        message: `Game System with id ${gameSystemId} not found`,
        code: 'GAME_SYSTEM_NOT_FOUND',
      });
    }
  }

  // Créneau et réservations relus sous verrou du lieu : une réservation
  // concurrente ne peut pas prendre la même plage entre nos vérifications.
  // `excludeSessionId` : la séance déplacée ne se bloque pas elle-même.
  private async assertLocationBookable(
    tx: Prisma.TransactionClient,
    locationId: string,
    range: TimeRange,
    excludeSessionId?: string,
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
        ...(excludeSessionId && { id: { not: excludeSessionId } }),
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
      await this.assertGameSystemExists(this.prisma, gameSystemId);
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
    if (dto.gameSystemId) {
      assertCampaignGameSystem(dto.gameSystemId, campaign.gameSystemId);
    }
    return {
      gameSystemId: campaign.gameSystemId,
      maxPlayers: dto.maxPlayers ?? campaign.maxPlayers,
    };
  }
}
