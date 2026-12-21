// Appelé par ConfigModule au démarrage : l'API refuse de démarrer si une
// variable indispensable manque, au lieu de planter plus tard (ex. au premier
// login sans JWT_SECRET).
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const errors: string[] = [];

  for (const key of ['DATABASE_URL', 'DATABASE_URL_UNPOOLED', 'JWT_SECRET']) {
    if (typeof config[key] !== 'string' || config[key] === '') {
      errors.push(`${key} est requis`);
    }
  }

  // En production, un secret faible permettrait de forger des tokens
  const secret = config.JWT_SECRET;
  if (
    config.NODE_ENV === 'production' &&
    typeof secret === 'string' &&
    (secret.length < 32 || secret === 'change-me')
  ) {
    errors.push('JWT_SECRET doit faire au moins 32 caractères en production');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration invalide : ${errors.join(', ')}`);
  }
  return config;
}
