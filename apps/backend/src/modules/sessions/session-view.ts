import { ParticipationStatus, SessionParticipantRole } from '@prisma/client';

type Participation = {
  userId: string;
  role: SessionParticipantRole;
  status: ParticipationStatus;
};

export type Seats = {
  max: number | null;
  confirmed: number;
  pending: number;
  // Places encore libres face aux joueurs confirmés ; null si pas de limite
  remaining: number | null;
};

export function seatsOf(
  maxPlayers: number | null,
  participants: Participation[],
): Seats {
  const players = participants.filter(
    (p) => p.role === SessionParticipantRole.PLAYER,
  );
  const count = (status: ParticipationStatus) =>
    players.filter((p) => p.status === status).length;
  const confirmed = count(ParticipationStatus.CONFIRMED);

  return {
    max: maxPlayers,
    confirmed,
    pending: count(ParticipationStatus.PENDING),
    remaining: maxPlayers == null ? null : Math.max(0, maxPlayers - confirmed),
  };
}

// Rôle et statut de l'utilisateur dans la séance, null s'il n'y participe pas
export function participationOf(
  participants: Participation[],
  userId: string,
): Pick<Participation, 'role' | 'status'> | null {
  const own = participants.find((p) => p.userId === userId);
  return own ? { role: own.role, status: own.status } : null;
}

// Statuts qui comptent encore pour la séance : seule source de vérité,
// partagée par les filtres Prisma et les calculs en mémoire
export const ACTIVE_STATUSES: readonly ParticipationStatus[] = [
  ParticipationStatus.PENDING,
  ParticipationStatus.CONFIRMED,
];

export const isActive = (p: Pick<Participation, 'status'>) =>
  ACTIVE_STATUSES.includes(p.status);
