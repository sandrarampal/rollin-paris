import type { CreateCampaignPayload } from "@/api/campaign";
import type { ExperienceLevel } from "@/utils/campaignLabels";

export type TStatus = CreateCampaignPayload["status"];

export type TCampaignValues = {
  name: string;
  gameSystemId: string;
  status: TStatus;
  experienceLevel: ExperienceLevel | "";
  maxPlayers: string;
  // Saisie en heures, envoyée en minutes au back
  sessionDurationHours: string;
  description: string;
};

export type TCampaignErrors = Partial<Record<keyof TCampaignValues, string>>;

export const initialValues: TCampaignValues = {
  name: "",
  gameSystemId: "",
  status: "OPEN",
  experienceLevel: "",
  maxPlayers: "",
  sessionDurationHours: "",
  description: "",
};

export const validate = (values: TCampaignValues): TCampaignErrors => {
  const errors: TCampaignErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Le nom doit contenir au moins 2 caractères.";
  }
  if (!values.gameSystemId) {
    errors.gameSystemId = "Choisissez un système de jeu.";
  }
  if (values.maxPlayers) {
    const maxPlayers = Number(values.maxPlayers);
    if (!Number.isInteger(maxPlayers) || maxPlayers < 1) {
      errors.maxPlayers = "Indiquez un nombre entier de joueurs (1 minimum).";
    }
  }
  if (values.sessionDurationHours) {
    const hours = Number(values.sessionDurationHours);
    if (!Number.isFinite(hours) || hours <= 0) {
      errors.sessionDurationHours = "Indiquez une durée positive.";
    }
  }

  return errors;
};

export const toPayload = (values: TCampaignValues): CreateCampaignPayload => {
  const description = values.description.trim();

  // Les champs optionnels vides ne sont pas envoyés
  return {
    name: values.name.trim(),
    gameSystemId: values.gameSystemId,
    status: values.status,
    ...(values.experienceLevel && { experienceLevel: values.experienceLevel }),
    ...(values.maxPlayers && { maxPlayers: Number(values.maxPlayers) }),
    ...(values.sessionDurationHours && {
      averageSessionDuration: Math.round(
        Number(values.sessionDurationHours) * 60,
      ),
    }),
    ...(description && { description }),
  };
};
