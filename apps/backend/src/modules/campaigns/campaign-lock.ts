import { CampaignStatus, Prisma } from '@prisma/client';

export type LockedCampaign = {
  status: CampaignStatus;
  maxPlayers: number | null;
};

// Verrouille la campagne jusqu'à la fin de la transaction et renvoie son état à jour.
// Toute décision sur les places ou le recrutement doit se fonder sur ces valeurs,
// pas sur une lecture faite avant le verrou (elle peut être périmée).
export async function lockCampaign(
  tx: Prisma.TransactionClient,
  campaignId: string,
): Promise<LockedCampaign | undefined> {
  const [campaign] = await tx.$queryRaw<LockedCampaign[]>`
    SELECT "status", "maxPlayers" FROM campaigns WHERE id = ${campaignId} FOR UPDATE`;
  return campaign;
}
