import { describe, expect, it } from 'vitest';
import { ConfigError, readConfig } from './config.ts';

const env = {
  VERSION: 'abc',
  PORT: '3000',
  PUBLIC_ORIGIN: 'https://supermercado.duckdns.org',
  DATABASE_URL: 'postgres://u:p@db/supermercado',
  TRUSTED_PROXY: '172.30.0.10',
  AUDIT_PATH: '/data/audit',
  GOOGLE_CLIENT_ID: 'cliente.apps.googleusercontent.com',
  OWNER_GOOGLE_EMAIL: 'carlos@example.com',
  RECEIPT_READER_MODEL: 'claude-haiku-5-5',
  FILES_PATH: '/data/files',
  IMAGES_URL: 'http://images:3100',
};

describe('la configuración', () => {
  it('lee el .env', () => {
    expect(readConfig(env)).toEqual({ ...env, PORT: 3000 });
  });

  it('la clave de la IA puede faltar: la lectura falla sola (02 · R7.3)', () => {
    expect(readConfig({ ...env, ANTHROPIC_API_KEY: 'clave' }).ANTHROPIC_API_KEY).toBe('clave');
    expect(readConfig(env).ANTHROPIC_API_KEY).toBeUndefined();
  });

  it('frena si falta algo o está mal, nombrando las variables y nunca sus valores', () => {
    const wrong = {
      ...env,
      DATABASE_URL: undefined,
      PUBLIC_ORIGIN: 'https://secreto.example/',
      OWNER_GOOGLE_EMAIL: 'no-es-un-correo',
    };
    expect(() => readConfig(wrong)).toThrow(ConfigError);
    expect(() => readConfig(wrong)).toThrow(
      'Faltan o están mal estas variables del .env: PUBLIC_ORIGIN, DATABASE_URL, OWNER_GOOGLE_EMAIL',
    );
  });
});
