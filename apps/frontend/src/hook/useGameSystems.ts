"use client";

import { useEffect, useState } from "react";
import { gameSystemApi, type GameSystem } from "@/api";

export default function useGameSystems() {
  const [gameSystems, setGameSystems] = useState<GameSystem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    gameSystemApi
      .getGameSystems()
      .then(
        (data) => {
          if (!cancelled) setGameSystems(data);
        },
        (err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err : new Error(String(err)));
          }
        },
      )
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { gameSystems, isLoading, error };
}
