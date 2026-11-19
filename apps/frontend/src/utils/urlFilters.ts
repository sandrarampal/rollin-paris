// Valeur d'un filtre : un booléen vrai s'écrit « 1 », une valeur vide est omise
export type UrlFilterValues<K extends string> = Partial<
  Record<K, string | boolean | undefined>
>;

// Construit la query string des filtres, `params` associant chaque filtre au
// nom de son paramètre d'URL. Les paramètres de `base` qui ne sont pas des
// filtres sont conservés.
export const toFilterSearch = <K extends string>(
  params: Record<K, string>,
  values: UrlFilterValues<NoInfer<K>>,
  base = "",
): string => {
  const search = new URLSearchParams(base);
  for (const key of Object.keys(params) as K[]) {
    const value = values[key];
    search.delete(params[key]);
    if (value) search.set(params[key], value === true ? "1" : value);
  }
  return search.toString();
};
