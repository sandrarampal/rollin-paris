"use client";

import { useMemo } from "react";
import { userApi, type SentApplication } from "@/api";
import type { FindCampaignsQuery } from "@/api/campaign";
import Button from "@/components/Button";
import CampaignCard from "@/components/CampaignCard";
import CampaignFilters from "@/components/CampaignFilters";
import useApiResource from "@/hook/useApiResource";
import useCampaigns from "@/hook/useCampaigns";
import useUrlFilters from "@/hook/useUrlFilters";
import { EXPERIENCE_LEVEL_LABELS } from "@/utils/campaignLabels";

// Nom des paramètres d'URL ; `q` est partagé avec la SearchBar du header
const PARAMS = {
  name: "q",
  gameSystemId: "gameSystemId",
  experienceLevel: "experienceLevel",
} as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Ce que l'utilisateur a déjà fait sur ces campagnes, en badge sur la carte
const fetchMyOpenCampaigns = () => userApi.getMyCampaigns("OPEN");
const fetchMySentApplications = () => userApi.getMySentApplications();

const APPLICATION_BADGES: Record<SentApplication["status"], string> = {
  PENDING: "Candidature en attente",
  ACCEPTED: "Candidature acceptée",
  REJECTED: "Candidature refusée",
};

function parseGameSystemId(value: string | null) {
  return value && UUID_REGEX.test(value) ? value : undefined;
}

function parseExperienceLevel(
  value: string | null,
): FindCampaignsQuery["experienceLevel"] {
  return value && Object.hasOwn(EXPERIENCE_LEVEL_LABELS, value)
    ? (value as FindCampaignsQuery["experienceLevel"])
    : undefined;
}

export default function CampaignOpenedList() {
  const { searchParams, setFilters } = useUrlFilters(PARAMS);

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

  const {
    campaigns: openedCampaigns,
    isLoading,
    error,
    reload,
  } = useCampaigns({
    ...filters,
    status: "OPEN",
  });

  // Rôle (MJ / joueur) ou candidature déjà envoyée, par campagne. Si ces
  // appels échouent, les cartes s'affichent simplement sans badge.
  const myCampaigns = useApiResource(null, fetchMyOpenCampaigns);
  const sentApplications = useApiResource(null, fetchMySentApplications);
  const myStatus = useMemo(() => {
    const status = new Map<string, string>();
    sentApplications.data?.forEach((application) =>
      status.set(
        application.campaign.id,
        APPLICATION_BADGES[application.status],
      ),
    );
    // Le rôle prime : un joueur accepté apparaît comme « Vous jouez »
    myCampaigns.data?.forEach((campaign) =>
      status.set(
        campaign.id,
        campaign.myRole === "GAME_MASTER" ? "Vous êtes MJ" : "Vous jouez",
      ),
    );
    return status;
  }, [myCampaigns.data, sentApplications.data]);

  const hasFilters = Boolean(
    filters.name || filters.gameSystemId || filters.experienceLevel,
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Annonces
        </h1>
        <p className="text-lead text-muted">
          Trouvez une table qui recrute et proposez votre candidature.
        </p>
      </header>

      <CampaignFilters value={filters} onChange={setFilters} />

      {isLoading ? (
        <p className="text-body text-muted">Chargement des campagnes…</p>
      ) : error ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p role="alert" className="text-body text-error">
            Les campagnes n&apos;ont pas pu être chargées.
          </p>
          <Button
            content="Réessayer"
            variant="dark"
            type="button"
            onClick={reload}
          />
        </div>
      ) : openedCampaigns.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body text-muted">
            {hasFilters
              ? "Aucune campagne ouverte ne correspond à ces filtres."
              : "Aucune campagne ne recrute pour le moment."}
          </p>
          {hasFilters ? (
            <Button
              content="Réinitialiser les filtres"
              variant="dark"
              type="button"
              onClick={() => setFilters({})}
            />
          ) : (
            <Button
              content="Créer une campagne"
              variant="gold"
              href="/campaign-opened/new"
            />
          )}
        </div>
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
                  titleAs="h2"
                  campaign={campaign}
                  href={`/campaign-opened/${campaign.id}`}
                  badges={[myStatus.get(campaign.id)].filter(
                    (badge): badge is string => badge !== undefined,
                  )}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
