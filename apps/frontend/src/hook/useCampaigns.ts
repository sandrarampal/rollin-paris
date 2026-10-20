"use client";

import { useCallback, useEffect, useState } from "react";
import { campaignApi, type Campaign } from "@/api";
import type { FindCampaignsQuery } from "@/api/campaign";

type Result = {
  requestKey: string;
  campaigns: Campaign[];
  error: Error | null;
};

export default function useCampaigns(query: FindCampaignsQuery = {}) {
  // Incrémenté par refetch() pour relancer l'appel avec les mêmes filtres
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  // Clé stable : un nouvel objet `query` à chaque rendu ne relance pas l'appel
  const queryKey = JSON.stringify(query);
  const requestKey = `${queryKey}#${reloadCount}`;

  useEffect(() => {
    let cancelled = false;

    campaignApi.getCampaigns(JSON.parse(queryKey)).then(
      (campaigns) => {
        if (!cancelled) setResult({ requestKey, campaigns, error: null });
      },
      (err) => {
        if (cancelled) return;
        const error = err instanceof Error ? err : new Error(String(err));
        setResult((prev) => ({
          requestKey,
          campaigns: prev?.campaigns ?? [],
          error,
        }));
      },
    );

    // Ignore la réponse d'une requête obsolète (filtres changés entre-temps)
    return () => {
      cancelled = true;
    };
  }, [queryKey, requestKey]);

  const refetch = useCallback(() => setReloadCount((count) => count + 1), []);

  return {
    campaigns: result?.campaigns ?? [],
    isLoading: result?.requestKey !== requestKey,
    error: result?.requestKey === requestKey ? result.error : null,
    refetch,
  };
}
