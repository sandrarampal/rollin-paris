import { Prisma, SessionStatus } from '@prisma/client';

export type LockedSession = {
  status: SessionStatus;
  startsAt: Date;
  endsAt: Date;
  locationId: string;
  gameMasterId: string | null;
  campaignId: string | null;
  maxPlayers: number | null;
};

// Verrouille la séance jusqu'à la fin de la transaction et renvoie son état à jour.
// Deux modifications concurrentes (double clic, deux onglets) s'exécutent l'une
// après l'autre, la seconde décidant sur l'état laissé par la première.
export async function lockSession(
  tx: Prisma.TransactionClient,
  sessionId: string,
): Promise<LockedSession | undefined> {
  const [session] = await tx.$queryRaw<LockedSession[]>`
    SELECT "status", "startsAt", "endsAt", "locationId", "gameMasterId", "campaignId", "maxPlayers"
    FROM sessions WHERE id = ${sessionId} FOR UPDATE`;
  return session;
}
