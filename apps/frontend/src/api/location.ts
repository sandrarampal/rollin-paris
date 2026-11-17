import { apiFetch } from "./client";
import type { Location, LocationAvailability } from "./types";

export function getLocations(): Promise<Location[]> {
  return apiFetch<Location[]>("/locations");
}

// Créneaux d'ouverture des 30 prochains jours, avec les plages déjà réservées
export function getAvailabilities(id: string): Promise<LocationAvailability[]> {
  return apiFetch<LocationAvailability[]>(
    `/locations/${encodeURIComponent(id)}/availabilities`,
  );
}
