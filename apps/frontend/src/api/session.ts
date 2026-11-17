import { apiFetch, withQuery } from "./client";
import type { Paginated, SessionSummary } from "./types";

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
  take?: number;
  skip?: number;
}

export function getSessions(
  query: FindSessionsQuery = {},
): Promise<Paginated<SessionSummary>> {
  return apiFetch<Paginated<SessionSummary>>(withQuery("/sessions", query));
}
