"use client";

import { locationApi } from "@/api";
import useApiResource from "./useApiResource";

export default function useLocations() {
  const { data, isLoading, error } = useApiResource(
    null,
    locationApi.getLocations,
  );

  return { locations: data ?? [], isLoading, error };
}
