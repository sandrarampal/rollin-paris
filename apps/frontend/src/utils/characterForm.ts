import type { Character } from "@/api";
import type {
  CreateCharacterPayload,
  UpdateCharacterPayload,
} from "@/api/character";

// Saisies brutes : la valeur reste une chaîne tant qu'elle n'est pas validée
export type TStatRow = { name: string; value: string };

export type TCharacterValues = {
  name: string;
  class: string;
  race: string;
  level: string;
  bio: string;
  stats: TStatRow[];
};

export type TCharacterErrors = Partial<Record<keyof TCharacterValues, string>>;

export const initialValues: TCharacterValues = {
  name: "",
  class: "",
  race: "",
  level: "1",
  bio: "",
  stats: [],
};

export const validate = (values: TCharacterValues): TCharacterErrors => {
  const errors: TCharacterErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Le nom doit contenir au moins 2 caractères.";
  }
  if (values.level) {
    const level = Number(values.level);
    if (!Number.isInteger(level) || level < 1) {
      errors.level = "Indiquez un niveau entier (1 minimum).";
    }
  }

  const names = values.stats.map((stat) => stat.name.trim().toLowerCase());
  if (names.some((name) => !name)) {
    errors.stats = "Chaque caractéristique doit avoir un nom.";
  } else if (new Set(names).size !== names.length) {
    errors.stats = "Deux caractéristiques portent le même nom.";
  } else if (
    values.stats.some(
      (stat) =>
        stat.value.trim() === "" || !Number.isFinite(Number(stat.value)),
    )
  ) {
    errors.stats = "Chaque caractéristique doit avoir une valeur numérique.";
  }

  return errors;
};

const toStats = (rows: TStatRow[]): Record<string, number> =>
  Object.fromEntries(rows.map((row) => [row.name.trim(), Number(row.value)]));

// Saisies nettoyées, un champ optionnel vide devient undefined
const normalize = (values: TCharacterValues) => ({
  name: values.name.trim(),
  class: values.class.trim() || undefined,
  race: values.race.trim() || undefined,
  level: values.level ? Number(values.level) : undefined,
  bio: values.bio.trim() || undefined,
});

// Les champs optionnels vides ne sont pas envoyés
export const toPayload = (
  values: TCharacterValues,
  campaignId: string,
): CreateCharacterPayload => {
  const { name, class: characterClass, race, level, bio } = normalize(values);

  return {
    name,
    campaignId,
    ...(characterClass && { class: characterClass }),
    ...(race && { race }),
    ...(level !== undefined && { level }),
    ...(bio && { bio }),
    ...(values.stats.length > 0 && { stats: toStats(values.stats) }),
  };
};

export const fromCharacter = (character: Character): TCharacterValues => ({
  name: character.name,
  class: character.class ?? "",
  race: character.race ?? "",
  level: character.level?.toString() ?? "",
  bio: character.bio ?? "",
  stats: Object.entries(character.stats ?? {}).map(([name, value]) => ({
    name,
    value: String(value),
  })),
});

// En édition, un champ vidé est envoyé à null pour être effacé en base. Les
// stats vides partent en {} : un null JSON est refusé par Prisma.
export const toUpdatePayload = (
  values: TCharacterValues,
): UpdateCharacterPayload => {
  const normalized = normalize(values);
  return {
    name: normalized.name,
    class: normalized.class ?? null,
    race: normalized.race ?? null,
    level: normalized.level ?? null,
    bio: normalized.bio ?? null,
    stats: toStats(values.stats),
  };
};
