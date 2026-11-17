"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import Button from "@/components/Button";
import SessionCard from "@/components/SessionCard";
import SessionFilters, {
  parseKind,
  type SessionFiltersValue,
  toOneShot,
} from "@/components/SessionFilters";
import useSessions from "@/hook/useSessions";
import {
  formatDayLabel,
  groupSessionsByDay,
  parseDateKey,
  toDateKey,
  toSessionRange,
} from "@/utils/sessionLabels";
import { isUuid } from "@/utils/uuid";

// Nom du paramètre d'URL de chaque filtre ; `satisfies` impose qu'un nouveau
// filtre reçoive son paramètre
const URL_PARAMS = {
  mine: "mine",
  kind: "kind",
  gameSystemId: "gameSystemId",
  locationId: "locationId",
  fromDay: "from",
  toDay: "to",
} as const satisfies Record<keyof SessionFiltersValue, string>;

const parseUuid = (value: string | null) =>
  value && isUuid(value) ? value : undefined;

const parseDay = (value: string | null) =>
  value && parseDateKey(value) ? value : undefined;

// Un début déjà passé (lien ancien) est retiré plutôt qu'affiché puis ignoré
const parseFromDay = (value: string | null) => {
  const day = parseDay(value);
  return day && day >= toDateKey(new Date()) ? day : undefined;
};

export default function SessionList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Les filtres sont lus depuis l'URL : partageables et conservés au rechargement
  const filters = useMemo<SessionFiltersValue>(
    () => ({
      mine: searchParams.get(URL_PARAMS.mine) === "1" || undefined,
      kind: parseKind(searchParams.get(URL_PARAMS.kind)),
      gameSystemId: parseUuid(searchParams.get(URL_PARAMS.gameSystemId)),
      locationId: parseUuid(searchParams.get(URL_PARAMS.locationId)),
      fromDay: parseFromDay(searchParams.get(URL_PARAMS.fromDay)),
      toDay: parseDay(searchParams.get(URL_PARAMS.toDay)),
    }),
    [searchParams],
  );

  const handleFiltersChange = useCallback(
    (next: SessionFiltersValue) => {
      const params = new URLSearchParams();
      for (const [key, param] of Object.entries(URL_PARAMS)) {
        const value = next[key as keyof SessionFiltersValue];
        if (value) params.set(param, value === true ? "1" : value);
      }
      const search = params.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname],
  );

  // Recalculé à chaque rendu : passé minuit, un début devenu « aujourd'hui »
  // est ignoré dès le rendu suivant. Les bornes sont des minuits, donc la clé
  // de requête ne change pas d'un rendu à l'autre
  const range = toSessionRange(filters.fromDay, filters.toDay);

  const {
    sessions,
    total,
    hasData,
    hasMore,
    isLoading,
    error,
    loadMore,
    reload,
  } = useSessions(
    // Plage vide : rien à demander au back
    range && {
      ...range,
      gameSystemId: filters.gameSystemId,
      locationId: filters.locationId,
      participating: filters.mine,
      oneShot: toOneShot(filters.kind),
    },
  );

  const days = useMemo(() => groupSessionsByDay(sessions), [sessions]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-h1 font-bold text-gold">
            Prochaines sessions
          </h1>
          <p className="text-lead text-muted">
            Les séances à venir, jour par jour.
          </p>
        </div>
        <Button content="Nouvelle séance" variant="gold" href="/sessions/new" />
      </header>

      <SessionFilters value={filters} onChange={handleFiltersChange} />

      {range === null ? (
        <p role="alert" className="text-body text-error">
          La date de fin doit être après la date de début et dans le futur.
        </p>
      ) : !hasData ? (
        error ? (
          <div className="flex flex-col items-start gap-2">
            <p role="alert" className="text-body text-error">
              Impossible de charger les sessions : {error.message}
            </p>
            <Button
              content="Réessayer"
              variant="dark"
              type="button"
              onClick={reload}
            />
          </div>
        ) : (
          <p className="text-body text-muted">Chargement des sessions…</p>
        )
      ) : sessions.length === 0 ? (
        <p className="text-body text-muted">
          {filters.mine
            ? "Vous n’avez aucune session à venir pour ces filtres."
            : "Aucune session à venir ne correspond à ces filtres."}
        </p>
      ) : (
        <>
          <p className="text-label text-muted" aria-live="polite">
            {total} session{total > 1 ? "s" : ""} à venir
          </p>

          <div className="flex flex-col gap-8">
            {days.map((day) => (
              <section
                key={day.key}
                aria-labelledby={`day-${day.key}`}
                className="flex flex-col gap-4"
              >
                <h2
                  id={`day-${day.key}`}
                  className="border-b border-border pb-2 font-display text-lead font-bold text-gold"
                >
                  {formatDayLabel(day.date)}
                </h2>
                <ul className="flex flex-col gap-4">
                  {day.items.map((session) => (
                    <li key={session.id}>
                      <SessionCard session={session} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Les séances déjà reçues pour ces filtres restent affichées : un
              échec de « Voir plus » ne vide pas la liste */}
          {error ? (
            <div className="flex flex-col items-center gap-2">
              <p role="alert" className="text-body text-error">
                Impossible de charger les sessions : {error.message}
              </p>
              <Button
                content="Réessayer"
                variant="dark"
                type="button"
                onClick={reload}
              />
            </div>
          ) : (
            hasMore && (
              <div className="flex justify-center">
                <Button
                  content={isLoading ? "Chargement…" : "Voir plus"}
                  variant="dark"
                  type="button"
                  disabled={isLoading}
                  onClick={loadMore}
                />
              </div>
            )
          )}
        </>
      )}
    </main>
  );
}
