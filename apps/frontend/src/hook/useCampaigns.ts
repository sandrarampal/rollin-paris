"use client";

import { campaignApi } from "@/api";
import type { FindCampaignsQuery } from "@/api/campaign";
import useApiResource from "./useApiResource";

export default function useCampaigns(query: FindCampaignsQuery = {}) {
  const { data, isLoading, error, reload } = useApiResource(
    query,
    campaignApi.getCampaigns,
  );

  // La liste précédente reste affichée pendant le rechargement et en cas
  // d'erreur, pour éviter un écran vide à chaque changement de filtre
  return { campaigns: data ?? [], isLoading, error, reload };
}
