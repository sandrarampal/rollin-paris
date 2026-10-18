// Page demandée avant la redirection vers /login (cf. AuthGuard). On
// n'accepte qu'un chemin interne pour éviter une redirection vers un autre site.
export default function getRedirectPath(): string {
  const redirect = new URLSearchParams(window.location.search).get("redirect");
  return redirect?.startsWith("/") && !redirect.startsWith("//")
    ? redirect
    : "/dashboard";
}
