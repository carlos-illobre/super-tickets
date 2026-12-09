import { describe, expect, it } from 'vitest';
import { ConfigError, readConfig } from './config.ts';

const env = {
  VERSION: 'abc',
  PORT: '3000',
  PUBLIC_ORIGIN: 'https://supermercado.duckdns.org',
  DATABASE_URL: 'postgres://u:p@db/supermercado',
  TRUSTED_PROXY: '172.30.0.10',
};

describe('la configuración', () => {
  it('lee el .env', () => {
    expect(readConfig(env)).toEqual({ ...env, PORT: 3000 });
  });

  it('frena si falta algo o está mal, nombrando las variables y nunca sus valores', () => {
    const wrong = { ...env, DATABASE_URL: undefined, PUBLIC_ORIGIN: 'https://secreto.example/' };
    expect(() => readConfig(wrong)).toThrow(ConfigError);
    expect(() => readConfig(wrong)).toThrow(
      'Faltan o están mal estas variables del .env: PUBLIC_ORIGIN, DATABASE_URL',
    );
  });
});
