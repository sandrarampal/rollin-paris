export default function getRedirectPath(): string {
  const redirect = new URLSearchParams(window.location.search).get("redirect");
  if (!redirect) return "/dashboard";

  try {
    const url = new URL(redirect, window.location.origin);
    if (url.origin !== window.location.origin) return "/dashboard";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/dashboard";
  }
}
