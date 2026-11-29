import { apiFetch, withQuery } from "./client";
import type { FindSessionsQuery } from "./session";
import type {
  Campaign,
  MyCampaign,
  Paginated,
  ReceivedApplication,
  SentApplication,
  SessionSummary,
  User,
} from "./types";

export type UpdateUserPayload = {
  email?: string;
  pseudo?: string;
  avatarUrl?: string | null;
  password?: string;
  // Exigé par le back pour changer l'email ou le mot de passe
  currentPassword?: string;
};

export function getUsers(): Promise<User[]> {
  return apiFetch<User[]>("/users");
}

// Profil public renvoyé par la recherche (sans email)
export type UserProfile = Pick<User, "id" | "pseudo" | "avatarUrl">;

// Recherche partielle sur le pseudo (2 caractères minimum, 10 résultats max)
export function searchUsers(pseudo: string): Promise<UserProfile[]> {
  return apiFetch<UserProfile[]>(withQuery("/users/search", { pseudo }));
}

export function getUser(): Promise<User> {
  return apiFetch<User>(`/users/me`);
}

export function updateUser(payload: UpdateUserPayload): Promise<User> {
  return apiFetch<User>(`/users/me`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteUser(): Promise<void> {
  return apiFetch(`/users/me`, {
    method: "DELETE",
  });
}

// Séances où l'utilisateur est MJ (brouillons compris) ou participant actif
export function getMySessions(
  query: Omit<FindSessionsQuery, "participating"> = {},
): Promise<Paginated<SessionSummary>> {
  return apiFetch<Paginated<SessionSummary>>(
    withQuery("/users/me/sessions", query),
  );
}

// Sans statut : toutes sauf les campagnes terminées
export function getMyCampaigns(
  status?: Campaign["status"],
): Promise<MyCampaign[]> {
  return apiFetch<MyCampaign[]>(withQuery("/users/me/campaigns", { status }));
}

// Candidatures en attente sur les campagnes que l'utilisateur mène
export function getMyApplications(): Promise<ReceivedApplication[]> {
  return apiFetch<ReceivedApplication[]>("/users/me/applications");
}

// Candidatures envoyées par l'utilisateur, tous statuts, les plus récentes d'abord
export function getMySentApplications(): Promise<SentApplication[]> {
  return apiFetch<SentApplication[]>("/users/me/applications/sent");
}
