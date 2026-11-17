import { apiFetch, withQuery } from "./client";
import type {
  Paginated,
  ParticipationResponse,
  SessionDetail,
  SessionParticipation,
  SessionSummary,
} from "./types";

export interface FindSessionsQuery {
  // Dates ISO 8601 ; sans `from`, le back renvoie les séances en cours et à venir
  from?: string;
  to?: string;
  // Séances qui commencent à partir de cette date (ISO 8601)
  startsFrom?: string;
  gameSystemId?: string;
  locationId?: string;
  // true : uniquement les séances où l'utilisateur est MJ ou participant
  participating?: boolean;
  // true : one-shots uniquement ; false : séances de campagne uniquement
  oneShot?: boolean;
  take?: number;
  skip?: number;
}

export function getSessions(
  query: FindSessionsQuery = {},
): Promise<Paginated<SessionSummary>> {
  return apiFetch<Paginated<SessionSummary>>(withQuery("/sessions", query));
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
