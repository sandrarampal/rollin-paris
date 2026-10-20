"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import type { FindCampaignsQuery } from "@/api/campaign";
import Button from "@/components/Button";
import Input from "@/components/Input";
import Select from "@/components/Select";
import useGameSystems from "@/hook/useGameSystems";
import {
  EXPERIENCE_LEVEL_LABELS,
  type ExperienceLevel,
} from "@/utils/campaignLabels";

// ALL_LEVELS n'est pas proposé : le back l'inclut déjà pour chaque niveau choisi
const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  "BEGINNER",
  "INTERMEDIATE",
  "EXPERT",
];

const NAME_DEBOUNCE_MS = 300;

type TCampaignFilters = {
  value: FindCampaignsQuery;
  onChange: (value: FindCampaignsQuery) => void;
};

export default function CampaignFilters({ value, onChange }: TCampaignFilters) {
  const { gameSystems } = useGameSystems();

  // La saisie du nom est locale puis transmise après une pause, pour ne pas
  // lancer une requête à chaque touche
  const [name, setName] = useState(value.name ?? "");
  const [prevValueName, setPrevValueName] = useState(value.name);

  // Resynchronise la saisie si le nom change depuis l'extérieur
  // (recherche du header, bouton Réinitialiser)
  if (value.name !== prevValueName) {
    setPrevValueName(value.name);
    setName(value.name ?? "");
  }

  useEffect(() => {
    const trimmed = name.trim();
    if (trimmed === (value.name ?? "")) return;

    const timer = setTimeout(
      () => onChange({ ...value, name: trimmed || undefined }),
      NAME_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [name, value, onChange]);

  const hasFilters = Boolean(
    value.name || value.gameSystemId || value.experienceLevel,
  );

  return (
    <div
      role="search"
      aria-label="Filtrer les campagnes"
      className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <Input
        type="search"
        label="Nom"
        placeholder="Rechercher une campagne…"
        icon={<Search />}
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="sm:min-w-64 sm:flex-1"
      />

      <Select
        label="Système de jeu"
        value={value.gameSystemId ?? ""}
        onChange={(event) =>
          onChange({
            ...value,
            gameSystemId: event.target.value || undefined,
          })
        }
      >
        <option value="">Tous les systèmes</option>
        {gameSystems.map((gameSystem) => (
          <option key={gameSystem.id} value={gameSystem.id}>
            {gameSystem.name}
          </option>
        ))}
      </Select>

      <Select
        label="Niveau"
        value={value.experienceLevel ?? ""}
        onChange={(event) =>
          onChange({
            ...value,
            experienceLevel:
              (event.target.value as ExperienceLevel) || undefined,
          })
        }
      >
        <option value="">Tous les niveaux</option>
        {EXPERIENCE_LEVELS.map((level) => (
          <option key={level} value={level}>
            {EXPERIENCE_LEVEL_LABELS[level]}
          </option>
        ))}
      </Select>

      {hasFilters && (
        <Button
          content="Réinitialiser"
          variant="dark"
          type="button"
          onClick={() => onChange({})}
        />
      )}
    </div>
  );
}
