// Los servicios en Configuración (08 · R7; ADR-018): de dónde sale cada dato, las claves que nunca
// vuelven, guardar con la confirmación, borrar, validar, la auditoría y el servidor sin clave maestra.
import { createSealer } from '@carlos-illobre/server-kit';
import type { Kysely } from 'kysely';
import { describe, expect, it } from 'vitest';
import { mailConfig } from '../../testing/mail.ts';
import { testServer } from '../../testing/server.ts';
import { servicesServer } from '../../testing/service-settings.ts';
import { servicesConfig, testMasterKey } from '../../testing/services.ts';
import { createServiceStore } from './services/store.ts';
import type { DB } from './tables.generated.ts';

const serverKey = 'sk-ant-del-servidor-0001-abcd';
const appKey = 'sk-ant-de-la-aplicacion-xk9Q';
const withServerKey = { ...servicesConfig, ANTHROPIC_API_KEY: serverKey };

describe('cómo se ven los servicios', () => {
  it('settings-E13: la clave del servidor se ve por cómo termina y «Del servidor», nunca entera', async () => {
    const { server, view, cookie } = await servicesServer(withServerKey);
    const response = await server.request('/api/settings', { headers: { Cookie: cookie } });
    const text = await response.text();
    expect(text).not.toContain(serverKey);
    expect((await view()).ai).toEqual({
      apiKey: { last4: 'abcd', source: 'server' },
      model: { value: 'claude-haiku-5-5', source: 'server' },
    });
    await server.close();
  });

  it('una clave corta no muestra cómo termina: solo que está configurada', async () => {
    const { server, view } = await servicesServer({
      ...servicesConfig,
      ANTHROPIC_API_KEY: 'corta',
    });
    expect((await view()).ai.apiKey).toEqual({ last4: null, source: 'server' });
    await server.close();
  });

  it('settings-E26: sin la contraseña de la casilla en ningún lado, el mail dice qué falta y no hay dirección', async () => {
    const { server, view, settings, cookie } = await servicesServer({
      ...servicesConfig,
      ...mailConfig,
      MAILBOX_PASSWORD: '',
    });
    const mail = (await view()).mail;
    expect(mail.missing).toEqual(['password']);
    expect(mail.password).toEqual({ last4: null, source: 'none' });
    expect(mail.host).toEqual({ value: 'imap.example.net', source: 'server' });
    expect(settings.mailbox()).toBeNull();
    const all = await (
      await server.request('/api/settings', { headers: { Cookie: cookie } })
    ).json();
    expect(all.receiptsAddress).toBeNull();
    await server.close();
  });

  it('settings-E25: sin la clave maestra se ven, no se guardan', async () => {
    const { server, view, put, googleProof } = await servicesServer({
      ANTHROPIC_API_KEY: serverKey,
    });
    expect((await view()).canSave).toBe(false);
    const saved = await put('ai', {
      apiKey: appKey,
      model: 'claude-haiku-5-5',
      proof: await googleProof(),
    });
    expect(saved.status).toBe(503);
    expect(await saved.json()).toEqual({ error: 'no-master-key' });
    expect((await view()).ai.apiKey.source).toBe('server');
    await server.close();
  });
});

describe('guardar la IA', () => {
  it('settings-E16: con la confirmación se guarda, vale enseguida y dice «Guardado en la aplicación»', async () => {
    const { server, view, put, googleProof, settings } = await servicesServer(withServerKey);
    const saved = await put('ai', {
      apiKey: appKey,
      model: 'claude-sonnet-5-5',
      proof: await googleProof(),
    });
    expect(await saved.json()).toEqual({ ok: true });
    expect((await view()).ai).toEqual({
      apiKey: { last4: 'xk9Q', source: 'app' },
      model: { value: 'claude-sonnet-5-5', source: 'app' },
    });
    expect(settings.ai()).toEqual({ apiKey: appKey, model: 'claude-sonnet-5-5' });
    await server.close();
  });

  it('settings-E16: sellado en la base: la copia no tiene la clave y abre solo con la clave maestra', async () => {
    const { server, put, googleProof } = await servicesServer();
    await put('ai', { apiKey: appKey, model: 'claude-haiku-5-5', proof: await googleProof() });
    const rows = await (server.platform.db as Kysely<DB>)
      .selectFrom('settings.services')
      .selectAll()
      .execute();
    expect(rows.map(({ name }) => name)).toEqual(['anthropic-api-key']);
    const sealed = (rows[0] as { sealed: Uint8Array }).sealed;
    expect(Buffer.from(sealed).toString('latin1')).not.toContain(appKey);
    const sealer = createSealer(Buffer.from(testMasterKey, 'base64'));
    expect(sealer.open(sealed, 'services:anthropic-api-key')).toBe(appKey);
    await server.close();
  });

  it('settings-E17: sin confirmar, o con una prueba usada, no se guarda nada', async () => {
    const { server, view, put, googleProof, changes } = await servicesServer(withServerKey);
    const proof = await googleProof();
    const body = { apiKey: appKey, model: 'claude-haiku-5-5', proof };
    expect((await put('ai', body)).status).toBe(200);
    const again = await put('ai', { ...body, apiKey: `${appKey}-otra` });
    expect(again.status).toBe(403);
    expect(await again.json()).toEqual({ error: 'confirmation-failed' });
    expect((await put('ai', { ...body, proof: { passkey: {} } })).status).toBe(403);
    expect((await view()).ai.apiKey.last4).toBe('xk9Q');
    expect(changes()).toHaveLength(1);
    await server.close();
  });

  it('settings-E18: con Google, la cuenta de Carlos guarda; otra cuenta no', async () => {
    const { server, view, put, googleProof } = await servicesServer();
    const body = { apiKey: appKey, model: 'claude-haiku-5-5' };
    const other = await put('ai', {
      ...body,
      proof: await googleProof({ email: 'otra@example.com' }),
    });
    expect(other.status).toBe(403);
    expect((await view()).ai.apiKey.source).toBe('none');
    expect((await put('ai', { ...body, proof: await googleProof() })).status).toBe(200);
    expect((await view()).ai.apiKey.source).toBe('app');
    await server.close();
  });

  it('settings-E19: borrar la clave guardada vuelve a la del servidor', async () => {
    const { server, view, put, googleProof, settings } = await servicesServer(withServerKey);
    const model = 'claude-haiku-5-5';
    await put('ai', { apiKey: appKey, model, proof: await googleProof() });
    const cleared = await put('ai', { apiKey: null, model, proof: await googleProof() });
    expect(cleared.status).toBe(200);
    expect((await view()).ai.apiKey).toEqual({ last4: 'abcd', source: 'server' });
    expect(settings.ai().apiKey).toBe(serverKey);
    await server.close();
  });

  it('settings-E23: la auditoría anota qué cambió y qué se borró, nunca el valor; lo mismo no anota nada', async () => {
    const { server, put, googleProof, changes } = await servicesServer(withServerKey);
    await put('ai', { apiKey: appKey, model: 'claude-haiku-5-5', proof: await googleProof() });
    await put('ai', { model: 'claude-haiku-5-5', proof: await googleProof() });
    await put('ai', { apiKey: null, model: 'claude-opus-5-5', proof: await googleProof() });
    expect(changes()).toEqual([
      ['service-changed', { service: 'ai', changed: ['anthropic-api-key'], cleared: [] }],
      [
        'service-changed',
        { service: 'ai', changed: ['receipt-reader-model'], cleared: ['anthropic-api-key'] },
      ],
    ]);
    expect(JSON.stringify(server.platform.audit.read(2026))).not.toContain(appKey);
    await server.close();
  });

  it('el modelo tiene que ser uno de la lista, y la clave hasta 200 caracteres', async () => {
    const { server, put, googleProof } = await servicesServer();
    const proof = await googleProof();
    expect((await put('ai', { model: 'claude-inventado', proof })).status).toBe(400);
    expect(
      (await put('ai', { apiKey: 'x'.repeat(201), model: 'claude-haiku-5-5', proof })).status,
    ).toBe(400);
    await server.close();
  });
});

const mail = {
  host: 'IMAP.gmail.com',
  user: 'tickets@example.net',
  password: 'abcd efgh ijkl mnop',
  receiptsAddress: 'tickets@example.net',
  ownerAddress: 'carlos@example.com',
};

describe('guardar el mail', () => {
  it('guarda los cinco datos, completa el buzón y avisa para reconectar', async () => {
    const { server, view, put, googleProof, settings } = await servicesServer();
    let changed = 0;
    settings.onMailboxChange(() => (changed += 1));
    expect((await put('mail', { ...mail, proof: await googleProof() })).status).toBe(200);
    expect(changed).toBe(1);
    expect(settings.mailbox()).toEqual({ ...mail, host: 'imap.gmail.com' });
    expect(settings.receiptsAddress()).toBe('tickets@example.net');
    const seen = await view();
    expect(seen.mail.password).toEqual({ last4: 'mnop', source: 'app' });
    expect(seen.mail.missing).toEqual([]);
    // Sin contraseña queda la guardada; nada cambió, no avisa.
    const { password: _, ...rest } = mail;
    expect((await put('mail', { ...rest, proof: await googleProof() })).status).toBe(200);
    expect(changed).toBe(1);
    await server.close();
  });

  it('settings-E24: una dirección mal escrita o un servidor que no es un nombre no se guardan', async () => {
    const { server, put, googleProof, view } = await servicesServer();
    const proof = await googleProof();
    expect((await put('mail', { ...mail, ownerAddress: 'carlos@', proof })).status).toBe(400);
    expect((await put('mail', { ...mail, host: '10.0.0.1', proof })).status).toBe(400);
    expect((await put('mail', { ...mail, host: 'db', proof })).status).toBe(400);
    expect((await view()).mail.missing).toHaveLength(5);
    await server.close();
  });
});

describe('al arrancar', () => {
  it('un valor que no abre con la clave maestra se deja y vale el del servidor, en la auditoría', async () => {
    const { server, put, googleProof, changes } = await servicesServer(withServerKey);
    await put('ai', { apiKey: appKey, model: 'claude-haiku-5-5', proof: await googleProof() });
    // Otra clave maestra sobre la misma base.
    const other = Buffer.alloc(32, 1).toString('base64');
    const { platform } = server;
    const store = createServiceStore(
      { ...platform, config: { ...platform.config, SERVICES_MASTER_KEY: other } },
      platform.db as Kysely<DB>,
    );
    await store.load();
    expect(store.value('apiKey')).toBe(serverKey);
    expect(store.source('apiKey')).toBe('server');
    expect(changes().at(-1)).toEqual(['service-unreadable', { name: 'anthropic-api-key' }]);
    await server.close();
  });

  it('un modelo del .env sin precio conocido no arranca', async () => {
    await expect(
      testServer(undefined, { config: { RECEIPT_READER_MODEL: 'claude-inventado' } }),
    ).rejects.toThrow('RECEIPT_READER_MODEL');
  });
});
