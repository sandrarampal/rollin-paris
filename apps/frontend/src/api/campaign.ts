import { apiFetch } from "./client";
import type { Campaign, CampaignApplication } from "./types";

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

export type UpdateCampaignPayload = Partial<CreateCampaignPayload>;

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
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
  }
  const search = params.toString();
  return apiFetch<Campaign[]>(`/campaigns${search ? `?${search}` : ""}`);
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

export function applyToCampaign(
  campaignId: string,
  message?: string,
): Promise<CampaignApplication> {
  return apiFetch<CampaignApplication>(
    `/campaigns/${encodeURIComponent(campaignId)}/applications`,
    { method: "POST", body: JSON.stringify({ message }) },
  );
}
