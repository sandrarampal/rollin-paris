"use client";

import { campaignApi } from "@/api";
import useApiResource from "./useApiResource";

export default function useCampaign(id: string) {
  const { data, isLoading, error, reload } = useApiResource(
    id,
    campaignApi.getCampaign,
  );

  return {
    // Pas de campagne précédente affichée pendant le chargement d'une autre
    campaign: isLoading || error ? null : data,
    isLoading,
    error,
    reload,
  };
}
