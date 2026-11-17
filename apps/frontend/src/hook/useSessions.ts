"use client";

import { useCallback, useEffect, useState } from "react";
import { type SessionSummary, sessionApi } from "@/api";
import type { FindSessionsQuery } from "@/api/session";

export type SessionsQuery = Omit<FindSessionsQuery, "take" | "skip">;

type Pages = {
  // Filtres auxquels appartiennent ces pages
  key: string;
  sessions: SessionSummary[];
  total: number;
  // Pages reçues et pages demandées (« Voir plus » en ajoute une)
  loaded: number;
  wanted: number;
  error: Error | null;
};

const emptyPages = (key: string): Pages => ({
  key,
  sessions: [],
  total: 0,
  loaded: 0,
  wanted: 1,
  error: null,
});

// Charge les séances page par page (`skip`) ; `query` à null n'envoie rien.
// Les pages sont rattachées aux filtres : un changement de filtre repart de
// zéro, sans jamais afficher les séances des anciens filtres. En cas d'erreur,
// les pages déjà reçues pour ces filtres sont conservées et `reload` relance
// la page manquante.
export default function useSessions(
  query: SessionsQuery | null,
  pageSize = 20,
) {
  const key = JSON.stringify(query);
  const [state, setState] = useState<Pages>(() => emptyPages(key));
  const pages = state.key === key ? state : emptyPages(key);

  // Met à jour les pages des filtres courants, en ignorant celles d'anciens
  const update = useCallback(
    (change: (pages: Pages) => Pages) =>
      setState((prev) => change(prev.key === key ? prev : emptyPages(key))),
    [key],
  );

  const needsPage =
    query !== null && pages.loaded < pages.wanted && pages.error === null;
  const { loaded } = pages;

  useEffect(() => {
    if (!needsPage) return;
    let cancelled = false;

    sessionApi
      .getSessions({
        ...(JSON.parse(key) as SessionsQuery),
        skip: loaded * pageSize,
        take: pageSize,
      })
      .then(
        (page) => {
          if (cancelled) return;
          update((prev) => {
            // Une séance créée entre deux pages décale l'offset : sans ce
            // filtre, la dernière de la page précédente reviendrait en double
            const ids = new Set(prev.sessions.map((s) => s.id));
            return {
              ...prev,
              sessions: [
                ...prev.sessions,
                ...page.items.filter((s) => !ids.has(s.id)),
              ],
              total: page.total,
              loaded: prev.loaded + 1,
            };
          });
        },
        (err) => {
          if (cancelled) return;
          const error = err instanceof Error ? err : new Error(String(err));
          update((prev) => ({ ...prev, error }));
        },
      );

    return () => {
      cancelled = true;
    };
  }, [key, loaded, needsPage, pageSize, update]);

  const loadMore = useCallback(
    () => update((prev) => ({ ...prev, wanted: prev.loaded + 1 })),
    [update],
  );
  const reload = useCallback(
    () => update((prev) => ({ ...prev, error: null })),
    [update],
  );

  return {
    sessions: pages.sessions,
    total: pages.total,
    // Au moins une page reçue pour les filtres courants
    hasData: pages.loaded > 0,
    hasMore: pages.loaded > 0 && pages.sessions.length < pages.total,
    isLoading: needsPage,
    error: pages.error,
    loadMore,
    reload,
  };
}
