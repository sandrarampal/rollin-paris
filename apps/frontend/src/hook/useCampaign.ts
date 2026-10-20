"use client";

import { useEffect, useState } from "react";
import { campaignApi, type Campaign } from "@/api";

type Result = {
  id: string;
  campaign: Campaign | null;
  error: Error | null;
};

export default function useCampaign(id: string) {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let cancelled = false;

    campaignApi.getCampaign(id).then(
      (campaign) => {
        if (!cancelled) setResult({ id, campaign, error: null });
      },
      (err) => {
        if (cancelled) return;
        const error = err instanceof Error ? err : new Error(String(err));
        setResult({ id, campaign: null, error });
      },
    );

    // Ignore la réponse d'une requête obsolète (navigation vers une autre campagne)
    return () => {
      cancelled = true;
    };
  }, [id]);

  const isCurrent = result?.id === id;

  return {
    campaign: isCurrent ? result.campaign : null,
    isLoading: !isCurrent,
    error: isCurrent ? result.error : null,
  };
}
