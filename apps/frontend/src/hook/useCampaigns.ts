"use client";

import { useEffect, useState } from "react";
import { campaignApi, type Campaign } from "@/api";
import type { FindCampaignsQuery } from "@/api/campaign";

type Result = {
  requestKey: string;
  campaigns: Campaign[];
  error: Error | null;
};

export default function useCampaigns(query: FindCampaignsQuery = {}) {
  const [result, setResult] = useState<Result | null>(null);

  // Clé stable : un nouvel objet `query` à chaque rendu ne relance pas l'appel
  const requestKey = JSON.stringify(query);

  useEffect(() => {
    let cancelled = false;

    campaignApi.getCampaigns(JSON.parse(requestKey)).then(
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
  }, [requestKey]);

  return {
    campaigns: result?.campaigns ?? [],
    isLoading: result?.requestKey !== requestKey,
    error: result?.requestKey === requestKey ? result.error : null,
  };
}
