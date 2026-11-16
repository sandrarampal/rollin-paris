import { ApiError } from "@/api";

// Messages du back (anglais) traduits pour l'utilisateur
export function getApplicationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      if (error.code === "ALREADY_MEMBER") {
        return "Vous êtes déjà membre de cette campagne.";
      }
      if (error.code === "CAMPAIGN_FULL") {
        return "Cette campagne est complète.";
      }
      if (error.code === "ALREADY_APPLIED") {
        return "Vous avez déjà candidaté à cette campagne.";
      }
    }
    if (error.status === 403) {
      return "Cette campagne n'accepte pas de candidatures.";
    }
    if (error.status === 404) return "Cette campagne n'existe plus.";
    if (error.status === 400) return `Données invalides : ${error.message}`;
  }
  return "L'envoi de la candidature a échoué.";
}
