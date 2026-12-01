import { apiFetch } from "./client";
import type { AuthResponse, User } from "./types";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  pseudo: string;
  password: string;
  avatarUrl?: string;
}

export function login(payload: LoginPayload): Promise<AuthResponse> {
  // Le back pose le cookie de session dans la réponse
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function register(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function me(): Promise<User> {
  return apiFetch<User>("/auth/me");
}

// Le back révoque le token et efface le cookie (le JS ne peut pas le faire :
// il est httpOnly)
export function logout(): Promise<void> {
  return apiFetch<void>("/auth/logout", { method: "POST" });
}
