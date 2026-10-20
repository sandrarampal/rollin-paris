import { Clock, type LucideIcon, Signal, Users } from "lucide-react";
import type { Campaign } from "@/api";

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
  if (campaign.maxPlayers != null) {
    details.push({
      icon: Users,
      label: "Joueurs",
      value: `${campaign.maxPlayers} max`,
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
