import { ApiError, type ApiErrorCode } from "@/api/client";
import type { CreateSessionPayload } from "@/api/session";

export type TSessionStatus = CreateSessionPayload["status"];

export type TSessionValues = {
  title: string;
  theme: string;
  // "" : one-shot
  campaignId: string;
  gameSystemId: string;
  // Formats des champs natifs : "AAAA-MM-JJ" et "HH:MM", en heure locale
  date: string;
  startTime: string;
  endTime: string;
  locationId: string;
  locationNote: string;
  maxPlayers: string;
  status: TSessionStatus;
};

export type TSessionErrors = Partial<Record<keyof TSessionValues, string>>;

export const initialValues: TSessionValues = {
  title: "",
  theme: "",
  campaignId: "",
  gameSystemId: "",
  date: "",
  startTime: "",
  endTime: "",
  locationId: "",
  locationNote: "",
  maxPlayers: "",
  status: "DRAFT",
};

// Sans fuseau, "AAAA-MM-JJTHH:MM" est lu en heure locale
const toDate = (date: string, time: string): Date =>
  new Date(`${date}T${time}`);

export const validate = (
  values: TSessionValues,
  now: Date = new Date(),
): TSessionErrors => {
  const errors: TSessionErrors = {};

  if (values.title.trim().length < 2) {
    errors.title = "Le titre doit contenir au moins 2 caractères.";
  }
  if (!values.campaignId && !values.gameSystemId) {
    errors.gameSystemId = "Choisissez un système de jeu.";
  }
  if (!values.locationId) {
    errors.locationId = "Choisissez un lieu.";
  }
  if (!values.date) errors.date = "Choisissez une date.";
  if (!values.startTime) errors.startTime = "Indiquez l'heure de début.";
  if (!values.endTime) errors.endTime = "Indiquez l'heure de fin.";

  if (values.date && values.startTime && values.endTime) {
    const startsAt = toDate(values.date, values.startTime);
    // La séance tient sur une seule journée
    if (toDate(values.date, values.endTime) <= startsAt) {
      errors.endTime = "La fin doit être après le début.";
    } else if (startsAt <= now) {
      errors.startTime = "La séance doit commencer dans le futur.";
    }
  }

  if (values.maxPlayers) {
    const maxPlayers = Number(values.maxPlayers);
    if (!Number.isInteger(maxPlayers) || maxPlayers < 1) {
      errors.maxPlayers = "Indiquez un nombre entier de joueurs (1 minimum).";
    }
  }

  return errors;
};

export const toPayload = (values: TSessionValues): CreateSessionPayload => {
  const theme = values.theme.trim();
  const locationNote = values.locationNote.trim();

  // Les champs optionnels vides ne sont pas envoyés ; une séance de campagne
  // reprend le système de jeu de la campagne
  return {
    title: values.title.trim(),
    startsAt: toDate(values.date, values.startTime).toISOString(),
    endsAt: toDate(values.date, values.endTime).toISOString(),
    status: values.status,
    locationId: values.locationId,
    ...(values.campaignId
      ? { campaignId: values.campaignId }
      : { gameSystemId: values.gameSystemId }),
    ...(theme && { theme }),
    ...(locationNote && { locationNote }),
    ...(values.maxPlayers && { maxPlayers: Number(values.maxPlayers) }),
  };
};

// Erreurs métier du back rattachées au champ concerné
const FIELD_ERRORS: Partial<Record<ApiErrorCode, TSessionErrors>> = {
  OUTSIDE_LOCATION_AVAILABILITY: {
    locationId: "Ce lieu n'est pas ouvert sur ce créneau.",
  },
  LOCATION_ALREADY_BOOKED: {
    locationId: "Ce lieu est déjà réservé sur ce créneau.",
  },
  LOCATION_NOT_FOUND: { locationId: "Ce lieu n'existe plus." },
  GAME_SYSTEM_NOT_FOUND: { gameSystemId: "Ce système de jeu n'existe plus." },
  CAMPAIGN_NOT_FOUND: { campaignId: "Cette campagne n'existe plus." },
};

export type TSubmitErrors = { fields: TSessionErrors; form: string | null };

// Traduit l'échec de la création en erreurs de champ ou de formulaire
export const toSubmitErrors = (
  error: unknown,
  isCampaignSession: boolean,
): TSubmitErrors => {
  if (!(error instanceof ApiError)) {
    return { fields: {}, form: "La création de la séance a échoué." };
  }
  const fields = error.code && FIELD_ERRORS[error.code];
  if (fields) return { fields, form: null };
  if (error.status === 403) {
    // Pour une séance de campagne : la campagne appartient à un autre MJ
    return isCampaignSession
      ? {
          fields: {
            campaignId: "Seul le MJ de la campagne peut y créer une séance.",
          },
          form: null,
        }
      : {
          fields: {},
          form: "Vous n'avez pas le droit de créer cette séance.",
        };
  }
  if (error.status === 400) {
    return { fields: {}, form: `Données invalides : ${error.message}` };
  }
  return { fields: {}, form: "La création de la séance a échoué." };
};
