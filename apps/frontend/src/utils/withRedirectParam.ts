// Ajoute à un lien entre /login et /signup le paramètre redirect de la page
// courante, pour que la page demandée avant la connexion ne soit pas perdue
// (cf. AuthGuard et getRedirectPath).
export default function withRedirectParam(path: string): string {
  if (typeof window === "undefined") return path;

  const redirect = new URLSearchParams(window.location.search).get("redirect");
  return redirect ? `${path}?redirect=${encodeURIComponent(redirect)}` : path;
}
