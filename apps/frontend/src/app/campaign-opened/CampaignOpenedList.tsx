"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import type { FindCampaignsQuery } from "@/api/campaign";
import CampaignCard from "@/components/CampaignCard";
import CampaignFilters from "@/components/CampaignFilters";
import useCampaigns from "@/hook/useCampaigns";
import { EXPERIENCE_LEVEL_LABELS } from "@/utils/campaignLabels";

// Nom des paramètres d'URL ; `q` est partagé avec la SearchBar du header
const PARAMS = {
  name: "q",
  gameSystemId: "gameSystemId",
  experienceLevel: "experienceLevel",
} as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseGameSystemId(value: string | null) {
  return value && UUID_REGEX.test(value) ? value : undefined;
}

function parseExperienceLevel(
  value: string | null,
): FindCampaignsQuery["experienceLevel"] {
  return value && value in EXPERIENCE_LEVEL_LABELS
    ? (value as FindCampaignsQuery["experienceLevel"])
    : undefined;
}

export default function CampaignOpenedList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Les filtres sont lus depuis l'URL : partageables et conservés au rechargement
  const filters = useMemo<FindCampaignsQuery>(
    () => ({
      name: searchParams.get(PARAMS.name) ?? undefined,
      gameSystemId: parseGameSystemId(searchParams.get(PARAMS.gameSystemId)),
      experienceLevel: parseExperienceLevel(
        searchParams.get(PARAMS.experienceLevel),
      ),
    }),
    [searchParams],
  );

  const handleFiltersChange = useCallback(
    (next: FindCampaignsQuery) => {
      const params = new URLSearchParams();
      for (const [key, param] of Object.entries(PARAMS)) {
        const value = next[key as keyof FindCampaignsQuery];
        if (value) params.set(param, value);
      }
      const search = params.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname],
  );

  const {
    campaigns: openedCampaigns,
    isLoading,
    error,
  } = useCampaigns({
    ...filters,
    status: "OPEN",
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Campagnes ouvertes
        </h1>
        <p className="text-lead text-muted">
          Trouvez une table qui recrute et proposez votre candidature.
        </p>
      </header>

      <CampaignFilters value={filters} onChange={handleFiltersChange} />

      {isLoading ? (
        <p className="text-body text-muted">Chargement des campagnes…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          Impossible de charger les campagnes : {error.message}
        </p>
      ) : openedCampaigns.length === 0 ? (
        <p className="text-body text-muted">
          Aucune campagne ouverte ne correspond à ces filtres.
        </p>
      ) : (
        <>
          <p className="text-label text-muted" aria-live="polite">
            {openedCampaigns.length} campagne
            {openedCampaigns.length > 1 ? "s" : ""}
          </p>
          <ul className="flex flex-col gap-4">
            {openedCampaigns.map((campaign) => (
              <li key={campaign.id}>
                <CampaignCard
                  campaign={campaign}
                  href={`/campaign-opened/${campaign.id}`}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
