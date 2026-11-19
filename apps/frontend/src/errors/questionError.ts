import { ApiError } from "@/api";

export type QuestionAction = "ask" | "edit" | "answer" | "delete";

// Le back ne renvoie pas de code métier pour ces 403 : le message dépend de l'action
const FORBIDDEN: Record<QuestionAction, string> = {
  ask: "Vous ne pouvez pas poser de question sur cette campagne.",
  // 403 si la question a reçu une réponse ou si l'utilisateur n'en est pas l'auteur
  edit: "Vous ne pouvez plus modifier cette question.",
  answer: "Seul le MJ peut répondre à cette question.",
  delete: "Vous ne pouvez pas supprimer cette question.",
};

const FALLBACK: Record<QuestionAction, string> = {
  ask: "La question n'a pas pu être envoyée.",
  edit: "La question n'a pas pu être modifiée.",
  answer: "La réponse n'a pas pu être enregistrée.",
  delete: "La question n'a pas pu être supprimée.",
};

// 403 ou 404 : la question a changé (répondue, supprimée) depuis son affichage
export function isOutdatedQuestionError(error: unknown): boolean {
  return (
    error instanceof ApiError && (error.status === 403 || error.status === 404)
  );
}

export function getQuestionErrorMessage(
  error: unknown,
  action: QuestionAction,
): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return FORBIDDEN[action];
    if (error.status === 404) {
      return action === "ask"
        ? "Cette campagne n'existe plus."
        : "Cette question n'existe plus.";
    }
  }
  return FALLBACK[action];
}
