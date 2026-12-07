import type { CookieOptions } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';

// - httpOnly : le JS du navigateur ne peut pas lire le token (protège d'un vol par XSS)
// - sameSite lax : le cookie n'accompagne pas les requêtes POST/PATCH/DELETE
//   venues d'un autre site (protège du CSRF). Le front relaie l'API via son
//   proxy /backend : le cookie appartient au domaine du front.
// - secure : HTTPS uniquement en production (le dev tourne en HTTP)
// Les mêmes options (hors expiration) doivent servir à poser et à effacer le
// cookie, sinon le navigateur ne le supprime pas.
export const accessTokenCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};
