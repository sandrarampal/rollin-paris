import { apiFetch } from "./client";
import type { Character } from "./types";

export interface CreateCharacterPayload {
  name: string;
  class?: string;
  race?: string;
  level?: number;
  bio?: string;
  stats?: Record<string, number>;
  campaignId: string;
}

type NullableFields = "class" | "race" | "level" | "bio";

// null efface un champ optionnel ; un champ absent reste inchangé
export type UpdateCharacterPayload = Partial<
  Omit<CreateCharacterPayload, "campaignId" | NullableFields> & {
    [K in NullableFields]: NonNullable<CreateCharacterPayload[K]> | null;
  }
>;

// Le joueur n'est pas envoyé : le back le déduit du token
export function createCharacter(
  payload: CreateCharacterPayload,
): Promise<Character> {
  return apiFetch<Character>("/characters", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getCharacter(id: string): Promise<Character> {
  return apiFetch<Character>(`/characters/${encodeURIComponent(id)}`);
}

export function updateCharacter(
  payload: UpdateCharacterPayload,
  id: string,
): Promise<Character> {
  return apiFetch<Character>(`/characters/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteCharacter(id: string): Promise<void> {
  return apiFetch(`/characters/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
