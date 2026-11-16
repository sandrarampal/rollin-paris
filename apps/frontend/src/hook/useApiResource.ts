"use client";

import { useCallback, useEffect, useState } from "react";

type Result<T> = {
  requestKey: string;
  data: T | null;
  error: Error | null;
};

// Charge une ressource de l'API et la recharge quand `params` change.
// `fetcher` doit être stable (ex. une fonction de `campaignApi`) : seul le
// contenu de `params` relance l'appel, pas leur identité.
// `data` est la dernière valeur reçue : elle est conservée pendant le
// rechargement et en cas d'erreur, c'est à l'appelant de décider s'il
// l'affiche.
export default function useApiResource<P, T>(
  params: P,
  fetcher: (params: P) => Promise<T>,
) {
  const [result, setResult] = useState<Result<T> | null>(null);
  // Incrémenté par `reload` : relance l'appel sans changer de clé, donc sans
  // repasser en chargement (les données courantes restent affichées)
  const [reloadCount, setReloadCount] = useState(0);
  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  // Clé stable : un nouvel objet `params` à chaque rendu ne relance pas l'appel
  const requestKey = JSON.stringify(params ?? null);

  useEffect(() => {
    let cancelled = false;

    fetcher(JSON.parse(requestKey)).then(
      (data) => {
        if (!cancelled) setResult({ requestKey, data, error: null });
      },
      (err) => {
        if (cancelled) return;
        const error = err instanceof Error ? err : new Error(String(err));
        setResult((prev) => ({ requestKey, data: prev?.data ?? null, error }));
      },
    );

    // Ignore la réponse d'une requête obsolète (paramètres changés entre-temps)
    return () => {
      cancelled = true;
    };
  }, [requestKey, fetcher, reloadCount]);

  const isCurrent = result?.requestKey === requestKey;

  return {
    data: result?.data ?? null,
    isLoading: !isCurrent,
    error: isCurrent ? result.error : null,
    reload,
  };
}
