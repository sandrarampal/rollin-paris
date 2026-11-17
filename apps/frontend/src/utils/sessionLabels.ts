import type { SessionParticipation, SessionSummary } from "@/api";
import { formatRemainingSeats } from "./campaignLabels";

// Toutes les dates sont lues dans le fuseau du navigateur : un jour = une date
// locale, pour regrouper les séances comme l'utilisateur les vit

const pad = (value: number) => String(value).padStart(2, "0");

// Clé "AAAA-MM-JJ", même format que la valeur d'un <input type="date">
export const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Minuit (heure locale) du jour donné en "AAAA-MM-JJ" ; null si invalide
export const parseDateKey = (key: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day);
  // Rejette les dates qui débordent, ex. 2026-02-31
  return toDateKey(date) === key ? date : null;
};

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

// "HH:MM" en heure locale, même format que la valeur d'un <input type="time">
export const toTimeKey = (date: Date): string =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export type Day<T> = {
  key: string;
  date: Date;
  items: T[];
};

// Regroupe par jour de début des éléments déjà triés par date
export const groupByDay = <T>(
  items: T[],
  getStart: (item: T) => Date,
): Day<T>[] => {
  const days: Day<T>[] = [];
  for (const item of items) {
    const start = getStart(item);
    const key = toDateKey(start);
    const last = days.at(-1);
    if (last?.key === key) {
      last.items.push(item);
    } else {
      days.push({ key, date: start, items: [item] });
    }
  }
  return days;
};

export const groupSessionsByDay = (
  sessions: SessionSummary[],
): Day<SessionSummary>[] =>
  groupByDay(sessions, (session) => new Date(session.startsAt));

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

export const formatDayLabel = (date: Date, now: Date = new Date()): string => {
  const key = toDateKey(date);
  if (key === toDateKey(now)) return "Aujourd’hui";
  if (key === toDateKey(addDays(now, 1))) return "Demain";

  return capitalize(
    date.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      // L'année n'est utile que si elle diffère de l'année en cours
      ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
    }),
  );
};

const formatTime = (date: Date) =>
  date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

// "20:00 – 23:30", ou avec la date de fin si la séance finit un autre jour
export const formatTimeRange = (
  startsAt: string | Date,
  endsAt: string | Date,
): string => {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const endLabel =
    toDateKey(start) === toDateKey(end)
      ? formatTime(end)
      : `${end.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} ${formatTime(end)}`;
  return `${formatTime(start)} – ${endLabel}`;
};

export const formatSessionSeats = (seats: SessionSummary["seats"]): string => {
  if (seats.max && seats.remaining !== null) {
    return formatRemainingSeats(seats.remaining, seats.max);
  }
  return `${seats.confirmed} joueur${seats.confirmed > 1 ? "s" : ""} confirmé${seats.confirmed > 1 ? "s" : ""}`;
};

// Même règle que isActive côté back : invité ou inscrit, il occupe la séance
export const isActiveParticipation = ({
  status,
}: Pick<SessionParticipation, "status">): boolean =>
  status === "PENDING" || status === "CONFIRMED";

export const getParticipationLabel = ({
  role,
  status,
}: SessionParticipation): string => {
  if (role === "GAME_MASTER") return "Vous êtes MJ";
  const labels: Record<SessionParticipation["status"], string> = {
    CONFIRMED: "Vous participez",
    PENDING: "Participation en attente",
    DECLINED: "Vous avez décliné",
    CANCELLED: "Participation annulée",
    REMOVED: "Retiré par le MJ",
  };
  return labels[status];
};

// Convertit les jours choisis dans les filtres ("AAAA-MM-JJ", bornes incluses)
// en plage d'instants pour l'API. Un début futur ne garde que les séances qui
// commencent ce jour-là ou après ; un début passé ou du jour est ignoré : le
// back renvoie alors les séances en cours et à venir. null si la plage est vide.
export const toSessionRange = (
  fromDay: string | undefined,
  toDay: string | undefined,
  now: Date = new Date(),
): { startsFrom?: string; to?: string } | null => {
  const fromDate = fromDay ? parseDateKey(fromDay) : null;
  const toDate = toDay ? parseDateKey(toDay) : null;

  const startsFrom = fromDate && fromDate > now ? fromDate : undefined;
  // Jusqu'à la fin du dernier jour inclus
  const to = toDate ? addDays(toDate, 1) : undefined;

  if (to && to <= (startsFrom ?? now)) return null;
  return { startsFrom: startsFrom?.toISOString(), to: to?.toISOString() };
};
