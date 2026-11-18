import { apiFetch, withQuery } from "./client";
import type {
  Paginated,
  ParticipationResponse,
  SessionDetail,
  SessionParticipation,
  SessionStatus,
  SessionSummary,
} from "./types";

export interface CreateSessionPayload {
  title: string;
  theme?: string;
  // Dates ISO 8601
  startsAt: string;
  endsAt: string;
  maxPlayers?: number;
  status: Extract<SessionStatus, "DRAFT" | "PUBLISHED">;
  locationNote?: string;
  locationId: string;
  // Absent : one-shot
  campaignId?: string;
  // Obligatoire pour un one-shot ; hérité de la campagne sinon
  gameSystemId?: string;
}

export interface FindSessionsQuery {
  // Dates ISO 8601 ; sans `from`, le back renvoie les séances en cours et à venir
  from?: string;
  to?: string;
  // Séances qui commencent à partir de cette date (ISO 8601)
  startsFrom?: string;
  campaignId?: string;
  gameSystemId?: string;
  locationId?: string;
  // Par défaut : toutes sauf les séances annulées (brouillons du MJ compris)
  status?: SessionStatus;
  // true : uniquement les séances où l'utilisateur est MJ ou participant
  participating?: boolean;
  // true : one-shots uniquement ; false : séances de campagne uniquement
  oneShot?: boolean;
  // Statut de la participation de l'utilisateur (PENDING : invitations)
  participationStatus?: SessionParticipation["status"];
  take?: number;
  skip?: number;
}

export function getSessions(
  query: FindSessionsQuery = {},
): Promise<Paginated<SessionSummary>> {
  return apiFetch<Paginated<SessionSummary>>(withQuery("/sessions", query));
}

// Le MJ n'est pas envoyé : le back le déduit du token de l'utilisateur.
// La réponse est la séance brute (sans relations) : seul l'id sert ensuite
export function createSession(
  payload: CreateSessionPayload,
): Promise<{ id: string }> {
  return apiFetch<{ id: string }>("/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getSession(id: string): Promise<SessionDetail> {
  return apiFetch<SessionDetail>(`/sessions/${id}`);
}

// Un joueur confirme (s'inscrit) ou décline la séance
export function respondToSession(
  id: string,
  status: ParticipationResponse,
): Promise<SessionParticipation> {
  return apiFetch<SessionParticipation>(`/sessions/${id}/participation`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

// Le MJ invite un joueur, qui peut alors s'inscrire même hors de la campagne
export function inviteToSession(
  id: string,
  playerId: string,
): Promise<SessionParticipation> {
  return apiFetch<SessionParticipation>(
    `/sessions/${id}/participants/${playerId}`,
    { method: "POST" },
  );
}
