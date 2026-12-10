// «Probar» los servicios (08 · R7.4; ADR-018): con los datos que se están por guardar, sin guardar ni
// anotar nada; la clave en blanco prueba la que vale y la contraseña guardada no sale a otro servidor.
import { describe, expect, it } from 'vitest';
import { mailConfig } from '../../testing/mail.ts';
import { servicesServer } from '../../testing/service-settings.ts';
import { servicesConfig } from '../../testing/services.ts';

const model = 'claude-haiku-5-5';

describe('probar la IA', () => {
  it('settings-E14: una clave nueva que anda: «Anda», y no se guardó nada', async () => {
    const { server, test, view, asked, changes } = await servicesServer();
    const answer = await test('ai', { apiKey: 'sk-ant-nueva-que-anda', model });
    expect(await answer.json()).toEqual({ ok: true });
    expect(asked).toEqual([['ai', { apiKey: 'sk-ant-nueva-que-anda', model }]]);
    expect((await view()).ai.apiKey.source).toBe('none');
    expect(changes()).toEqual([]);
    await server.close();
  });

  it('settings-E15: una clave que Anthropic no acepta: «la clave no sirve»', async () => {
    const { server, test } = await servicesServer();
    const answer = await test('ai', { apiKey: 'sk-ant-mala', model });
    expect(await answer.json()).toEqual({ ok: false, problem: 'rejected-key' });
    await server.close();
  });

  it('sin clave escrita prueba la que vale; sin ninguna, la clave no sirve', async () => {
    const withKey = await servicesServer({
      ...servicesConfig,
      ANTHROPIC_API_KEY: 'sk-ant-servidor',
    });
    expect(await (await withKey.test('ai', { model })).json()).toEqual({ ok: true });
    expect(withKey.asked).toEqual([['ai', { apiKey: 'sk-ant-servidor', model }]]);
    await withKey.server.close();
    const without = await servicesServer();
    expect(await (await without.test('ai', { model })).json()).toEqual({
      ok: false,
      problem: 'rejected-key',
    });
    expect(without.asked).toEqual([]);
    expect((await without.test('ai', { model: 'claude-inventado' })).status).toBe(400);
    await without.server.close();
  });

  it('tiene tope: 10 por minuto por sesión', async () => {
    const { server, test } = await servicesServer();
    for (let i = 0; i < 10; i += 1) await test('ai', { apiKey: 'sk-ant-x', model });
    expect((await test('ai', { apiKey: 'sk-ant-x', model })).status).toBe(429);
    expect((await test('mail', { host: 'imap.gmail.com', user: 'u', password: 'p' })).status).toBe(
      429,
    );
    await server.close();
  });
});

describe('probar el mail', () => {
  it('settings-E20: entra a la casilla y anda; con una contraseña que no acepta, no', async () => {
    const { server, test, asked } = await servicesServer();
    const account = { host: 'imap.gmail.com', user: 'tickets@example.net' };
    expect(await (await test('mail', { ...account, password: 'buena' })).json()).toEqual({
      ok: true,
    });
    expect(asked).toEqual([['mail', { ...account, password: 'buena' }]]);
    expect(await (await test('mail', { ...account, password: 'mala' })).json()).toEqual({
      ok: false,
      problem: 'rejected',
    });
    await server.close();
  });

  it('settings-E21: la contraseña guardada solo se prueba en su servidor y con su casilla', async () => {
    const { server, test, asked } = await servicesServer({ ...servicesConfig, ...mailConfig });
    const same = { host: mailConfig.MAILBOX_HOST, user: mailConfig.MAILBOX_USER };
    expect(await (await test('mail', same)).json()).toEqual({ ok: true });
    expect(asked).toEqual([['mail', { ...same, password: mailConfig.MAILBOX_PASSWORD }]]);
    const otherHost = await test('mail', { ...same, host: 'imap.otro.example' });
    expect(otherHost.status).toBe(400);
    expect(await otherHost.json()).toEqual({ error: 'password-required' });
    expect((await test('mail', { ...same, user: 'otra@example.net' })).status).toBe(400);
    expect(asked).toHaveLength(1);
    await server.close();
  });

  it('sin contraseña en ningún lado, hay que escribirla; el servidor tiene que ser un nombre', async () => {
    const { server, test } = await servicesServer();
    expect((await test('mail', { host: 'imap.gmail.com', user: 'u' })).status).toBe(400);
    expect((await test('mail', { host: '127.0.0.1', user: 'u', password: 'p' })).status).toBe(400);
    await server.close();
  });
});
