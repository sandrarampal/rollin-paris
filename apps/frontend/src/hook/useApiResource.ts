"use client";

import { useEffect, useState } from "react";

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
  }, [requestKey, fetcher]);

  const isCurrent = result?.requestKey === requestKey;

  return {
    data: result?.data ?? null,
    isLoading: !isCurrent,
    error: isCurrent ? result.error : null,
  };
}
