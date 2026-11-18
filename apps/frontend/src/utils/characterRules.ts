import { ApiError, type Campaign } from "@/api";

// Une campagne terminée est figée : plus de création, modification ni suppression
export const isCampaignLocked = (campaign: Pick<Campaign, "status">): boolean =>
  campaign.status === "COMPLETED";

export type TCharacterAction = "create" | "update" | "delete";

type TActionMessages = {
  locked: string;
  forbidden: string;
  notFound: string;
  failed: string;
};

export const CHARACTER_MESSAGES: Record<TCharacterAction, TActionMessages> = {
  create: {
    locked: "La campagne est terminée : impossible d'y créer un personnage.",
    forbidden: "Seuls les joueurs de la campagne peuvent créer un personnage.",
    notFound: "Cette campagne n'existe plus.",
    failed: "La création du personnage a échoué.",
  },
  update: {
    locked:
      "La campagne est terminée : ce personnage ne peut plus être modifié.",
    forbidden: "Seuls le joueur et le MJ peuvent modifier ce personnage.",
    notFound: "Ce personnage n'existe plus.",
    failed: "La modification du personnage a échoué.",
  },
  delete: {
    locked:
      "La campagne est terminée : ce personnage ne peut plus être supprimé.",
    forbidden: "Seuls le joueur et le MJ peuvent supprimer ce personnage.",
    notFound: "Ce personnage n'existe plus.",
    failed: "La suppression du personnage a échoué.",
  },
};

// Traduit l'erreur d'une action sur un personnage en message affichable
export const getCharacterActionError = (
  error: unknown,
  action: TCharacterAction,
): string => {
  const messages = CHARACTER_MESSAGES[action];
  if (!(error instanceof ApiError)) return messages.failed;
  if (error.code === "CAMPAIGN_COMPLETED") return messages.locked;
  if (error.status === 400) return `Données invalides : ${error.message}`;
  if (error.status === 403) return messages.forbidden;
  if (error.status === 404) return messages.notFound;
  return messages.failed;
};
