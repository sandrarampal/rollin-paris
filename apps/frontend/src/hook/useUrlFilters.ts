"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { toFilterSearch, type UrlFilterValues } from "@/utils/urlFilters";

// Filtres d'une liste stockés dans l'URL : partageables et conservés au
// rechargement. `params` associe chaque filtre au nom de son paramètre. La
// lecture reste à l'appelant, qui valide chaque valeur avec son propre parseur.
export default function useUrlFilters<K extends string>(
  params: Record<K, string>,
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Clé par contenu : un objet `params` recréé à chaque rendu garde le même
  // `setFilters`
  const paramsKey = JSON.stringify(params);

  const setFilters = useCallback(
    (values: UrlFilterValues<K>) => {
      // Lu au moment de l'appel : les autres paramètres de l'URL sont conservés
      // sans que `setFilters` change à chaque navigation
      const search = toFilterSearch(
        JSON.parse(paramsKey) as Record<K, string>,
        values,
        window.location.search,
      );
      router.replace(search ? `${pathname}?${search}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname, paramsKey],
  );

  return { searchParams, setFilters };
}
