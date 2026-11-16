import { ApiError } from "@/api";

// Messages du back (anglais) traduits pour le MJ
export function getDecisionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      if (error.code === "CAMPAIGN_FULL") {
        return "La campagne est complète : impossible d'accepter un joueur de plus.";
      }
      if (error.code === "ALREADY_MEMBER") {
        return "Ce joueur est déjà membre de la campagne.";
      }
      if (error.code === "ALREADY_DECIDED") {
        return "Cette candidature a déjà été traitée. Rechargez la page.";
      }
    }
    if (error.status === 403) {
      return "Seul le MJ peut traiter cette candidature.";
    }
    if (error.status === 404) return "Cette candidature n'existe plus.";
  }
  return "La décision n'a pas pu être enregistrée.";
}
