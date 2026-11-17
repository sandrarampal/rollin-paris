"use client";

import Button from "@/components/Button";
import Input from "@/components/Input";
import Select from "@/components/Select";
import useGameSystems from "@/hook/useGameSystems";
import useLocations from "@/hook/useLocations";
import { toDateKey } from "@/utils/sessionLabels";

// Valeur du filtre « Type » -> paramètre `oneShot` du back
const ONE_SHOT_BY_KIND = { oneshot: true, campaign: false } as const;

export type SessionKind = keyof typeof ONE_SHOT_BY_KIND;

export const parseKind = (value: string | null): SessionKind | undefined =>
  value && Object.hasOwn(ONE_SHOT_BY_KIND, value)
    ? (value as SessionKind)
    : undefined;

export const toOneShot = (kind?: SessionKind) =>
  kind && ONE_SHOT_BY_KIND[kind];

export type SessionFiltersValue = {
  mine?: boolean;
  kind?: SessionKind;
  gameSystemId?: string;
  locationId?: string;
  fromDay?: string;
  toDay?: string;
};

type TSessionFilters = {
  value: SessionFiltersValue;
  onChange: (value: SessionFiltersValue) => void;
};

const SCOPES = [
  { mine: false, label: "Toutes les sessions" },
  { mine: true, label: "Mes sessions" },
];

export default function SessionFilters({ value, onChange }: TSessionFilters) {
  const gameSystems = useGameSystems();
  const locations = useLocations();
  const today = toDateKey(new Date());

  const hasFilters = Object.values(value).some(Boolean);

  return (
    <div
      role="search"
      aria-label="Filtrer les sessions"
      className="flex flex-col gap-4"
    >
      <div
        role="group"
        aria-label="Sessions affichées"
        className="flex self-start rounded-sm border border-border p-1"
      >
        {SCOPES.map(({ mine, label }) => {
          const active = Boolean(value.mine) === mine;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...value, mine: mine || undefined })}
              className={`cursor-pointer rounded-sm px-3 py-1 text-label transition-colors ${
                active
                  ? "bg-gold text-background"
                  : "text-foreground hover:text-gold"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <Select
          label="Type"
          value={value.kind ?? ""}
          onChange={(event) =>
            onChange({
              ...value,
              kind: parseKind(event.target.value),
            })
          }
        >
          <option value="">Tous les types</option>
          <option value="oneshot">One-shots</option>
          <option value="campaign">Séances de campagne</option>
        </Select>

        <Select
          label="Système de jeu"
          value={value.gameSystemId ?? ""}
          disabled={gameSystems.isLoading}
          error={
            gameSystems.error
              ? "Impossible de charger les systèmes de jeu"
              : undefined
          }
          onChange={(event) =>
            onChange({
              ...value,
              gameSystemId: event.target.value || undefined,
            })
          }
        >
          <option value="">Tous les systèmes</option>
          {/* Garde une option pour un filtre de l'URL absent de la liste */}
          {value.gameSystemId &&
            !gameSystems.gameSystems.some(
              (g) => g.id === value.gameSystemId,
            ) && (
              <option value={value.gameSystemId}>
                {gameSystems.isLoading ? "Chargement…" : "Système sélectionné"}
              </option>
            )}
          {gameSystems.gameSystems.map((gameSystem) => (
            <option key={gameSystem.id} value={gameSystem.id}>
              {gameSystem.name}
            </option>
          ))}
        </Select>

        <Select
          label="Lieu"
          value={value.locationId ?? ""}
          disabled={locations.isLoading}
          error={
            locations.error ? "Impossible de charger les lieux" : undefined
          }
          onChange={(event) =>
            onChange({ ...value, locationId: event.target.value || undefined })
          }
        >
          <option value="">Tous les lieux</option>
          {value.locationId &&
            !locations.locations.some((l) => l.id === value.locationId) && (
              <option value={value.locationId}>
                {locations.isLoading ? "Chargement…" : "Lieu sélectionné"}
              </option>
            )}
          {locations.locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name} · {location.city}
            </option>
          ))}
        </Select>

        <Input
          type="date"
          label="Du"
          min={today}
          max={value.toDay}
          value={value.fromDay ?? ""}
          onChange={(event) =>
            onChange({ ...value, fromDay: event.target.value || undefined })
          }
        />

        <Input
          type="date"
          label="Au"
          min={value.fromDay ?? today}
          value={value.toDay ?? ""}
          onChange={(event) =>
            onChange({ ...value, toDay: event.target.value || undefined })
          }
        />

        {hasFilters && (
          <Button
            content="Réinitialiser"
            variant="dark"
            type="button"
            onClick={() => onChange({})}
          />
        )}
      </div>
    </div>
  );
}
