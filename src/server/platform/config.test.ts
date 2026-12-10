import { describe, expect, it } from 'vitest';
import { ConfigError, mailboxOf, masterKeyOf, readConfig } from './config.ts';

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

  it('el buzón: sin alguna de sus variables queda apagado (ADR-018), y las direcciones bien', () => {
    expect(mailboxOf(readConfig(env))).toBeNull();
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
    expect(mailboxOf(readConfig({ ...env, ...mailbox, MAILBOX_PASSWORD: '' }))).toBeNull();
    expect(() =>
      readConfig({ ...env, MAILBOX_HOST: 'imap.example.com', RECEIPTS_ADDRESS: 'no-es' }),
    ).toThrow('Faltan o están mal estas variables del .env: RECEIPTS_ADDRESS');
  });

  it('la clave maestra: 32 bytes en base64, o nada; otra cosa no arranca (ADR-018)', () => {
    expect(masterKeyOf(readConfig(env))).toBeNull();
    expect(masterKeyOf(readConfig({ ...env, SERVICES_MASTER_KEY: '' }))).toBeNull();
    const key = Buffer.alloc(32, 7).toString('base64');
    expect(masterKeyOf(readConfig({ ...env, SERVICES_MASTER_KEY: key }))).toEqual(
      new Uint8Array(32).fill(7),
    );
    expect(() =>
      readConfig({ ...env, SERVICES_MASTER_KEY: Buffer.alloc(16).toString('base64') }),
    ).toThrow('Faltan o están mal estas variables del .env: SERVICES_MASTER_KEY');
  });
});
