"use client";

import { gameSystemApi } from "@/api";
import useApiResource from "./useApiResource";

export default function useGameSystems() {
  const { data, isLoading, error } = useApiResource(
    null,
    gameSystemApi.getGameSystems,
  );

  return { gameSystems: data ?? [], isLoading, error };
}
