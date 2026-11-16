import { Prisma } from '@prisma/client';

// Verrouille le lieu jusqu'à la fin de la transaction : deux réservations
// concurrentes sur un même lieu s'exécutent l'une après l'autre, la seconde
// voit donc la séance créée par la première. Renvoie false si le lieu n'existe pas.
export async function lockLocation(
  tx: Prisma.TransactionClient,
  locationId: string,
): Promise<boolean> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM locations WHERE id = ${locationId} FOR UPDATE`;
  return rows.length > 0;
}
