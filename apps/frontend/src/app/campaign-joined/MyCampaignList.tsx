"use client";

import { userApi, type MyCampaign } from "@/api";
import CampaignCard from "@/components/CampaignCard";
import useApiResource from "@/hook/useApiResource";
import useUrlFilters from "@/hook/useUrlFilters";
import {
  CAMPAIGN_ROLE_LABELS,
  CAMPAIGN_STATUS_LABELS,
  type CampaignRole,
  splitMyCampaigns,
} from "@/utils/campaignLabels";

// Nom des paramètres d'URL
const PARAMS = { role: "role", completed: "completed" } as const;

// Libellé du filtre de chaque rôle ; le type impose qu'un nouveau rôle ait le sien
const ROLE_FILTER_LABELS: Record<CampaignRole, string> = {
  GAME_MASTER: "En tant que MJ",
  PLAYER: "En tant que joueur",
};

const ROLES: { role: CampaignRole | undefined; label: string }[] = [
  { role: undefined, label: "Toutes" },
  ...(Object.keys(ROLE_FILTER_LABELS) as CampaignRole[]).map((role) => ({
    role,
    label: ROLE_FILTER_LABELS[role],
  })),
];

function parseRole(value: string | null): CampaignRole | undefined {
  return value && Object.hasOwn(CAMPAIGN_ROLE_LABELS, value)
    ? (value as CampaignRole)
    : undefined;
}

// Fetchers stables pour useApiResource. Sans statut, le back exclut les
// campagnes terminées : elles sont demandées à part, seulement si
// l'utilisateur veut les voir, sans recharger les autres.
const fetchCurrentCampaigns = () => userApi.getMyCampaigns();
const fetchCompletedCampaigns = (withCompleted: boolean) =>
  withCompleted
    ? userApi.getMyCampaigns("COMPLETED")
    : Promise.resolve<MyCampaign[]>([]);

// Plus récemment mises à jour d'abord, comme le tri du back
const byUpdatedAtDesc = (a: MyCampaign, b: MyCampaign) =>
  b.updatedAt.localeCompare(a.updatedAt);

export default function MyCampaignList() {
  const { searchParams, setFilters } = useUrlFilters(PARAMS);

  const role = parseRole(searchParams.get(PARAMS.role));
  const showCompleted = searchParams.get(PARAMS.completed) === "1";

  const current = useApiResource(undefined, fetchCurrentCampaigns);
  const completed = useApiResource(showCompleted, fetchCompletedCampaigns);
  const isLoading = current.isLoading;
  const error = current.error ?? completed.error;
  // Pendant le chargement des terminées, la liste courante reste affichée
  const campaigns = [
    ...(current.data ?? []),
    ...(showCompleted ? (completed.data ?? []) : []),
  ].sort(byUpdatedAtDesc);
  const { opened, closed } = splitMyCampaigns(campaigns, role);
  // Transmis au détail pour que son lien retour garde les filtres
  const query = searchParams.toString();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Mes campagnes
        </h1>
        <p className="text-lead text-muted">
          Les campagnes que vous menez ou que vous avez rejointes.
        </p>
      </header>

      <div
        role="search"
        aria-label="Filtrer mes campagnes"
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div
          role="group"
          aria-label="Rôle"
          className="flex flex-wrap self-start rounded-sm border border-border p-1"
        >
          {ROLES.map((option) => {
            const active = role === option.role;
            return (
              <button
                key={option.label}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setFilters({ role: option.role, completed: showCompleted })
                }
                className={`cursor-pointer rounded-sm px-3 py-1 text-label transition-colors ${
                  active
                    ? "bg-gold text-background"
                    : "text-foreground hover:text-gold"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-label text-foreground">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(event) =>
              setFilters({ role, completed: event.target.checked })
            }
            className="size-4 cursor-pointer accent-gold"
          />
          Afficher les campagnes terminées
        </label>
      </div>

      {isLoading ? (
        <p className="text-body text-muted">Chargement des campagnes…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          Impossible de charger vos campagnes : {error.message}
        </p>
      ) : (
        <>
          <CampaignSection
            title="Campagnes ouvertes"
            campaigns={opened}
            emptyMessage="Aucune campagne ouverte."
            showRole={!role}
            query={query}
          />
          <CampaignSection
            title="Campagnes fermées"
            campaigns={closed}
            emptyMessage={
              showCompleted
                ? "Aucune campagne fermée ou terminée."
                : "Aucune campagne fermée."
            }
            showRole={!role}
            showStatus
            query={query}
          />
        </>
      )}
    </main>
  );
}

type TCampaignSection = {
  title: string;
  campaigns: MyCampaign[];
  emptyMessage: string;
  // Badge de rôle inutile quand la liste est déjà filtrée sur un rôle
  showRole: boolean;
  // Distingue « Fermée », « En pause » et « Terminée » dans la même section
  showStatus?: boolean;
  // Query string de la liste, transmise au détail
  query: string;
};

function CampaignSection({
  title,
  campaigns,
  emptyMessage,
  showRole,
  showStatus = false,
  query,
}: TCampaignSection) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-baseline gap-2 border-b border-border pb-2 font-display text-lead font-bold text-foreground">
        {title}
        <span className="text-label font-normal text-muted">
          ({campaigns.length})
        </span>
      </h2>

      {campaigns.length === 0 ? (
        <p className="text-body text-muted">{emptyMessage}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {campaigns.map((campaign) => (
            <li key={campaign.id}>
              <CampaignCard
                campaign={campaign}
                href={`/campaign-joined/${campaign.id}${query ? `?${query}` : ""}`}
                badges={[
                  ...(showRole ? [CAMPAIGN_ROLE_LABELS[campaign.myRole]] : []),
                  ...(showStatus
                    ? [CAMPAIGN_STATUS_LABELS[campaign.status]]
                    : []),
                ]}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
