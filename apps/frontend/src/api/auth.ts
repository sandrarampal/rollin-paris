import { apiFetch, clearAccessToken, setAccessToken } from "./client";
import type { AuthTokenResponse, User } from "./types";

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

export async function login(
  payload: LoginPayload,
): Promise<AuthTokenResponse> {
  const response = await apiFetch<AuthTokenResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setAccessToken(response.accessToken);
  return response;
}

export async function register(
  payload: RegisterPayload,
): Promise<AuthTokenResponse> {
  const response = await apiFetch<AuthTokenResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setAccessToken(response.accessToken);
  return response;
}

export function me(): Promise<User> {
  return apiFetch<User>("/auth/me");
}

// Révoque le token côté serveur, puis le supprime du navigateur même si
// l'appel échoue (réseau coupé, token déjà expiré…).
export async function logout(): Promise<void> {
  try {
    await apiFetch<void>("/auth/logout", { method: "POST" });
  } finally {
    clearAccessToken();
  }
}
