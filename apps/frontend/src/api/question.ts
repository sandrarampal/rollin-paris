import { apiFetch } from "./client";
import type { CampaignQuestion } from "./types";

// Plus récentes d'abord (ordre du back)
export function getCampaignQuestions(
  campaignId: string,
): Promise<CampaignQuestion[]> {
  return apiFetch<CampaignQuestion[]>(
    `/campaigns/${encodeURIComponent(campaignId)}/questions`,
  );
}

// Campagne OPEN uniquement, interdit au MJ (403)
export function askQuestion(
  campaignId: string,
  question: string,
): Promise<CampaignQuestion> {
  return apiFetch<CampaignQuestion>(
    `/campaigns/${encodeURIComponent(campaignId)}/questions`,
    { method: "POST", body: JSON.stringify({ question }) },
  );
}

// Auteur uniquement, tant que la question n'a pas de réponse (403)
export function updateQuestion(
  id: string,
  question: string,
): Promise<CampaignQuestion> {
  return apiFetch<CampaignQuestion>(`/questions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ question }),
  });
}

// MJ uniquement ; une nouvelle réponse remplace la précédente
export function answerQuestion(
  id: string,
  answer: string,
): Promise<CampaignQuestion> {
  return apiFetch<CampaignQuestion>(
    `/questions/${encodeURIComponent(id)}/answer`,
    { method: "PATCH", body: JSON.stringify({ answer }) },
  );
}

// Auteur ou MJ
export function deleteQuestion(id: string): Promise<void> {
  return apiFetch(`/questions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
