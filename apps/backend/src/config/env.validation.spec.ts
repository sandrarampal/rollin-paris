import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const valid = {
    DATABASE_URL: 'postgresql://localhost/db',
    DATABASE_URL_UNPOOLED: 'postgresql://localhost/db',
    JWT_SECRET: 'change-me',
  };

  it('accepte une config de dev complète', () => {
    expect(validateEnv(valid)).toEqual(valid);
  });

  it('refuse une config sans DATABASE_URL ni JWT_SECRET', () => {
    expect(() => validateEnv({})).toThrow(
      'DATABASE_URL est requis, DATABASE_URL_UNPOOLED est requis, JWT_SECRET est requis',
    );
  });

  it('refuse un secret faible en production', () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: 'production' })).toThrow(
      'au moins 32 caractères',
    );
  });

  it('accepte un secret long en production', () => {
    const config = {
      ...valid,
      NODE_ENV: 'production',
      JWT_SECRET: 'x'.repeat(32),
    };
    expect(validateEnv(config)).toEqual(config);
  });
});
