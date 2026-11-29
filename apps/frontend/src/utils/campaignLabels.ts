import { Clock, type LucideIcon, Signal, Users } from "lucide-react";
import type { Campaign, CampaignApplication, MyCampaign } from "@/api";

export type ExperienceLevel = NonNullable<Campaign["experienceLevel"]>;

export const EXPERIENCE_LEVEL_LABELS: Record<ExperienceLevel, string> = {
  BEGINNER: "Débutant",
  INTERMEDIATE: "Intermédiaire",
  EXPERT: "Expert",
  ALL_LEVELS: "Tous niveaux",
};

export const formatDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${String(rest).padStart(2, "0")}`;
};

export const getRemainingSeats = (campaign: Campaign): number | null =>
  campaign.maxPlayers && campaign._count
    ? Math.max(campaign.maxPlayers - campaign._count.memberships, 0)
    : null;

export const formatRemainingSeats = (remaining: number, max: number): string =>
  remaining === 0
    ? `Complet (${max} joueurs)`
    : `${remaining} place${remaining > 1 ? "s" : ""} restante${remaining > 1 ? "s" : ""} sur ${max}`;

export type CampaignDetail = {
  icon: LucideIcon;
  label: string;
  value: string;
};

// Infos pratiques d'une campagne, en ignorant celles non renseignées
export const getCampaignDetails = (campaign: Campaign): CampaignDetail[] => {
  const details: CampaignDetail[] = [];

  if (campaign.experienceLevel) {
    details.push({
      icon: Signal,
      label: "Niveau",
      value: EXPERIENCE_LEVEL_LABELS[campaign.experienceLevel],
    });
  }
  if (campaign.maxPlayers) {
    const remaining = getRemainingSeats(campaign);
    details.push({
      icon: Users,
      label: "Joueurs",
      value:
        remaining === null
          ? `${campaign.maxPlayers} max`
          : formatRemainingSeats(remaining, campaign.maxPlayers),
    });
  }
  if (campaign.averageSessionDuration != null) {
    details.push({
      icon: Clock,
      label: "Durée de session",
      value: formatDuration(campaign.averageSessionDuration),
    });
  }

  return details;
};

export const CAMPAIGN_STATUS_LABELS: Record<Campaign["status"], string> = {
  OPEN: "Ouverte",
  CLOSED: "Fermée",
  PAUSED: "En pause",
  COMPLETED: "Terminée",
};

// Statut d'une candidature : libellé et couleur du badge
export const APPLICATION_STATUS_BADGES: Record<
  CampaignApplication["status"],
  { label: string; className: string }
> = {
  PENDING: { label: "En attente", className: "border-gold text-gold" },
  ACCEPTED: { label: "Acceptée", className: "border-success text-success" },
  REJECTED: { label: "Refusée", className: "border-error text-error" },
};

export type CampaignRole = MyCampaign["myRole"];

export const CAMPAIGN_ROLE_LABELS: Record<CampaignRole, string> = {
  GAME_MASTER: "MJ",
  PLAYER: "Joueur",
};

// Répartit mes campagnes entre ouvertes (qui recrutent) et fermées (fermées,
// en pause ou terminées), en ne gardant que le rôle demandé s'il est précisé
export const splitMyCampaigns = (
  campaigns: MyCampaign[],
  role?: CampaignRole,
): { opened: MyCampaign[]; closed: MyCampaign[] } => {
  const filtered = role
    ? campaigns.filter((campaign) => campaign.myRole === role)
    : campaigns;

  return {
    opened: filtered.filter((campaign) => campaign.status === "OPEN"),
    closed: filtered.filter((campaign) => campaign.status !== "OPEN"),
  };
};
