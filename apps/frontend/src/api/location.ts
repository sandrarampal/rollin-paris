import { apiFetch } from "./client";
import type { Location } from "./types";

export function getLocations(): Promise<Location[]> {
  return apiFetch<Location[]>("/locations");
}
