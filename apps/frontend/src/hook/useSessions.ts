"use client";

import { sessionApi } from "@/api";
import type { FindSessionsQuery } from "@/api/session";
import useApiResource from "./useApiResource";

export default function useSessions(query: FindSessionsQuery = {}) {
  const { data, isLoading, error, reload } = useApiResource(
    query,
    sessionApi.getSessions,
  );

  // La dernière page reçue est conservée pendant le rechargement et en cas
  // d'erreur (`hasData`) : l'appelant peut la garder affichée et proposer
  // `reload` plutôt que de vider l'écran
  return {
    sessions: data?.items ?? [],
    total: data?.total ?? 0,
    hasData: data !== null,
    isLoading,
    error,
    reload,
  };
}
