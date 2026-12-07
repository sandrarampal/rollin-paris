// Les appels passent par le proxy de Next.js (rewrite "/backend" dans
// next.config.ts) : le navigateur ne parle qu'au domaine du front, le cookie
// d'auth reste donc "même site" même si l'API est hébergée ailleurs.
const API_URL = "/backend";

// Codes métier renvoyés par le back dans le corps des erreurs (409, 404)
export type ApiErrorCode =
  | "ALREADY_APPLIED"
  | "ALREADY_MEMBER"
  | "ALREADY_DECIDED"
  | "CAMPAIGN_FULL"
  | "MAX_PLAYERS_BELOW_MEMBERS"
  | "GAME_SYSTEM_NOT_FOUND"
  | "CAMPAIGN_COMPLETED"
  | "SESSION_FULL"
  | "SESSION_CLOSED"
  | "SESSION_ALREADY_STARTED"
  | "NOT_A_CAMPAIGN_PLAYER"
  | "REMOVED_FROM_SESSION"
  | "ALREADY_PARTICIPANT"
  | "PLAYER_REMOVED"
  | "USER_NOT_FOUND"
  | "CAMPAIGN_NOT_FOUND"
  | "LOCATION_NOT_FOUND"
  | "OUTSIDE_LOCATION_AVAILABILITY"
  | "LOCATION_ALREADY_BOOKED"
  | "HAS_ACTIVE_CAMPAIGNS"
  | "HAS_UPCOMING_SESSIONS"
  | "INVALID_CURRENT_PASSWORD"
  | "EMAIL_TAKEN";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    // Code métier stable renvoyé par le back, à préférer au texte du message
    public readonly code?: ApiErrorCode,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Appelé sur tout 401 (cookie absent, expiré ou révoqué), pour que l'app
// termine la session sans que chaque page ait à le gérer. C'est le handler
// qui distingue une session expirée d'un simple visiteur non connecté.
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

type QueryValue = string | number | boolean | undefined;

// Ajoute à `path` les paramètres renseignés de `query` ; undefined et ""
// sont ignorés, mais 0 et false sont envoyés
export function withQuery<Q extends { [K in keyof Q]: QueryValue }>(
  path: string,
  query: Q,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query) as [string, QueryValue][]) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  // Headers normalise un objet, une instance Headers ou un tableau de paires
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Le JWT est dans un cookie httpOnly, illisible ici : même origine grâce au
  // proxy, le navigateur l'envoie tout seul
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (!res.ok) {
    if (res.status === 401) unauthorizedHandler?.();

    const body = await res
      .json()
      .then(
        (json: { message?: string | string[]; code?: ApiErrorCode }) => json,
      )
      .catch(() => undefined);
    const message = Array.isArray(body?.message)
      ? body.message.join(", ")
      : body?.message;

    throw new ApiError(res.status, message ?? res.statusText, body?.code);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}
