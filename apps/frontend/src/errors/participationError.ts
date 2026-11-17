import { ApiError } from "@/api";

// Messages du back (anglais) traduits pour l'utilisateur
const MESSAGES: Partial<Record<NonNullable<ApiError["code"]>, string>> = {
  SESSION_FULL: "Cette séance est complète.",
  SESSION_CLOSED: "Cette séance n'accepte plus d'inscriptions.",
  SESSION_ALREADY_STARTED: "Cette séance a déjà commencé.",
  NOT_A_CAMPAIGN_PLAYER:
    "Cette séance est réservée aux joueurs de la campagne et aux invités du MJ.",
  REMOVED_FROM_SESSION: "Le MJ vous a retiré de cette séance.",
  ALREADY_PARTICIPANT: "Ce joueur participe déjà à la séance.",
  PLAYER_REMOVED: "Ce joueur a été retiré de la séance : réintégrez-le.",
  USER_NOT_FOUND: "Ce joueur n'existe plus.",
};

export function getParticipationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
    if (error.status === 404) return "Cette séance n'existe plus.";
  }
  return "L'opération a échoué, veuillez réessayer.";
}
