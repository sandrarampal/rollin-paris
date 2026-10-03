import { apiFetch } from "./client";
import type { Campaign } from "./types";

export interface CreateCampaignPayload {
  name: string;
  description?: string;
  status: "OPEN" | "CLOSED" | "PAUSED" | "COMPLETED";
  maxPlayers?: number;
  averageSessionDuration?: number;
  experienceLevel?: "BEGINNER" | "INTERMEDIATE" | "EXPERT" | "ALL_LEVELS";
  gameMasterId: string;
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

export function getCampaigns(): Promise<Campaign[]> {
  return apiFetch<Campaign[]>("/campaigns");
}

export function getCampaign(id: string): Promise<Campaign> {
  return apiFetch<Campaign>(`/campaigns/${id}`);
}

export function updateCampaign(
  payload: UpdateCampaignPayload,
  id: string,
): Promise<Campaign> {
  return apiFetch<Campaign>(`/campaigns/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteCampaign(id: string): Promise<void> {
  return apiFetch(`/campaigns/${id}`, {
    method: "DELETE",
  });
}
