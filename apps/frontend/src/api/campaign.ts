import { apiFetch, withQuery } from "./client";
import type {
  ApplicationDecision,
  Campaign,
  CampaignApplication,
  CampaignApplicationWithApplicant,
  Character,
} from "./types";

export interface CreateCampaignPayload {
  name: string;
  description?: string;
  status: Campaign["status"];
  maxPlayers?: number;
  averageSessionDuration?: number;
  experienceLevel?: NonNullable<Campaign["experienceLevel"]>;
  // Le MJ n'est pas envoyé : le back le déduit du token de l'utilisateur
  gameSystemId: string;
}

type NullableFields =
  "description" | "maxPlayers" | "averageSessionDuration" | "experienceLevel";

// null efface un champ optionnel ; un champ absent reste inchangé
export type UpdateCampaignPayload = Partial<
  Omit<CreateCampaignPayload, NullableFields> & {
    [K in NullableFields]: NonNullable<CreateCampaignPayload[K]> | null;
  }
>;

export function createCampaign(
  payload: CreateCampaignPayload,
): Promise<Campaign> {
  return apiFetch<Campaign>("/campaigns", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface FindCampaignsQuery {
  name?: string;
  gameSystemId?: string;
  gameSystemName?: string;
  experienceLevel?: NonNullable<Campaign["experienceLevel"]>;
  status?: Campaign["status"];
}

export function getCampaigns(
  query: FindCampaignsQuery = {},
): Promise<Campaign[]> {
  return apiFetch<Campaign[]>(withQuery("/campaigns", query));
}

export function getCampaign(id: string): Promise<Campaign> {
  return apiFetch<Campaign>(`/campaigns/${encodeURIComponent(id)}`);
}

export function updateCampaign(
  payload: UpdateCampaignPayload,
  id: string,
): Promise<Campaign> {
  return apiFetch<Campaign>(`/campaigns/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteCampaign(id: string): Promise<void> {
  return apiFetch(`/campaigns/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function removeCampaignMember(
  campaignId: string,
  memberId: string,
): Promise<void> {
  return apiFetch(
    `/campaigns/${encodeURIComponent(campaignId)}/members/${encodeURIComponent(memberId)}`,
    { method: "DELETE" },
  );
}

export function applyToCampaign(
  campaignId: string,
  message?: string,
): Promise<CampaignApplication> {
  return apiFetch<CampaignApplication>(
    `/campaigns/${encodeURIComponent(campaignId)}/applications`,
    { method: "POST", body: JSON.stringify({ message }) },
  );
}

export function getCampaignApplications(
  campaignId: string,
): Promise<CampaignApplicationWithApplicant[]> {
  return apiFetch<CampaignApplicationWithApplicant[]>(
    `/campaigns/${encodeURIComponent(campaignId)}/applications`,
  );
}

export function decideApplication(
  id: string,
  status: ApplicationDecision,
): Promise<CampaignApplicationWithApplicant> {
  return apiFetch<CampaignApplicationWithApplicant>(
    `/applications/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify({ status }) },
  );
}

// Réservé au MJ et aux joueurs de la campagne (403 sinon)
export function getCampaignCharacters(
  campaignId: string,
): Promise<Character[]> {
  return apiFetch<Character[]>(
    `/campaigns/${encodeURIComponent(campaignId)}/characters`,
  );
}
