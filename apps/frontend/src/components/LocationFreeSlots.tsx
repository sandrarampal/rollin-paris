"use client";

import { useMemo } from "react";
import { locationApi } from "@/api";
import useApiResource from "@/hook/useApiResource";
import { freeRanges, type TFreeRange } from "@/utils/freeRanges";
import {
  formatDayLabel,
  formatTimeRange,
  groupByDay,
} from "@/utils/sessionLabels";

type TLocationFreeSlots = {
  locationId: string;
  onPick: (range: TFreeRange) => void;
};

// Plages libres du lieu sur les 30 prochains jours (période par défaut du back),
// regroupées par jour ; un clic pré-remplit la date et les heures
export default function LocationFreeSlots({
  locationId,
  onPick,
}: TLocationFreeSlots) {
  const { data, isLoading, error } = useApiResource(
    locationId,
    locationApi.getAvailabilities,
  );

  const days = useMemo(
    () => groupByDay(freeRanges(data ?? []), (range) => range.startsAt),
    [data],
  );

  if (isLoading) {
    return <p className="text-label text-muted">Chargement des créneaux…</p>;
  }
  if (error) {
    return (
      <p role="alert" className="text-label text-error">
        Impossible de charger les créneaux : {error.message}
      </p>
    );
  }
  if (days.length === 0) {
    return (
      <p className="text-label text-muted">
        Aucun créneau libre dans ce lieu sur les 30 prochains jours.
      </p>
    );
  }

  return (
    <section
      aria-label="Créneaux libres du lieu"
      className="flex max-h-64 flex-col gap-3 overflow-y-auto rounded-sm border border-border p-3"
    >
      <p className="text-label text-muted">
        Créneaux libres — cliquez pour pré-remplir la date et les heures.
      </p>
      {days.map((day) => (
        <div key={day.key} className="flex flex-col gap-1.5">
          <h3 className="font-display text-label font-bold text-gold">
            {formatDayLabel(day.date)}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {day.items.map((range) => (
              <li key={range.startsAt.toISOString()}>
                <button
                  type="button"
                  onClick={() => onPick(range)}
                  className="rounded-sm border border-border-strong px-2 py-1 text-label text-foreground hover:border-gold hover:text-gold"
                >
                  {formatTimeRange(
                    range.startsAt.toISOString(),
                    range.endsAt.toISOString(),
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
