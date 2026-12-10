import { describe, expect, it } from 'vitest';
import { ConfigError, mailboxOf, readConfig } from './config.ts';

const env = {
  VERSION: 'abc',
  PORT: '3000',
  PUBLIC_ORIGIN: 'https://super-tickets.duckdns.org',
  DATABASE_URL: 'postgres://u:p@db/super_tickets',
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

  it('el buzón: todas sus variables o ninguna (vacías cuentan como ninguna), y las direcciones bien', () => {
    expect(mailboxOf(readConfig(env))).toBeNull();
    const empty = { MAILBOX_HOST: '', MAILBOX_USER: '', MAILBOX_PASSWORD: '' };
    expect(mailboxOf(readConfig({ ...env, ...empty, RECEIPTS_ADDRESS: '' }))).toBeNull();
    const mailbox = {
      MAILBOX_HOST: 'imap.example.com',
      MAILBOX_USER: 'tickets@example.net',
      MAILBOX_PASSWORD: 'clave',
      RECEIPTS_ADDRESS: 'tickets@example.net',
      OWNER_MAIL_ADDRESS: 'carlos@example.com',
    };
    expect(mailboxOf(readConfig({ ...env, ...mailbox }))).toEqual({
      host: 'imap.example.com',
      user: 'tickets@example.net',
      password: 'clave',
      receiptsAddress: 'tickets@example.net',
      ownerAddress: 'carlos@example.com',
    });
    expect(() =>
      readConfig({ ...env, MAILBOX_HOST: 'imap.example.com', RECEIPTS_ADDRESS: 'no-es' }),
    ).toThrow(
      'Faltan o están mal estas variables del .env: MAILBOX_USER, MAILBOX_PASSWORD, OWNER_MAIL_ADDRESS, RECEIPTS_ADDRESS',
    );
  });
});
