import { apiFetch } from "./client";
import { GameSystem } from "./types";

export interface CreateGameSystemPayload {
  name: string;
  description?: string;
  tags?: string[];
}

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
