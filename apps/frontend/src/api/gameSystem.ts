import { apiFetch } from "./client";
import { GameSystem } from "./types";

export interface CreateGameSystemPayload {
  name: string;
  description?: string;
}

export type UpdateGameSystemPayload = Partial<CreateGameSystemPayload>;

export function createGameSystem(
  payload: CreateGameSystemPayload,
): Promise<GameSystem> {
  return apiFetch<GameSystem>("/game-systems", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getGameSystems(): Promise<GameSystem[]> {
  return apiFetch<GameSystem[]>("/game-systems");
}

export function getGameSystem(id: string): Promise<GameSystem> {
  return apiFetch<GameSystem>(`/game-systems/${encodeURIComponent(id)}`);
}

export function updateGameSystem(
  payload: UpdateGameSystemPayload,
  id: string,
): Promise<GameSystem> {
  return apiFetch<GameSystem>(`/game-systems/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteGameSystem(id: string): Promise<void> {
  return apiFetch(`/game-systems/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
