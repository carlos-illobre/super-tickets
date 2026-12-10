import { describe, expect, it, vi } from 'vitest';
import {
  mailConfig,
  mailServer,
  ownerAddress,
  signedMail,
  testMailbox,
} from '../../testing/mail.ts';
import { servicesServer } from '../../testing/service-settings.ts';
import { servicesConfig } from '../../testing/services.ts';

describe('el buzón (03 · R3.2; ADR-013)', () => {
  it('escucha solo si el .env configura el buzón', async () => {
    expect((await mailServer()).box.listening).toBe(true);
    expect((await mailServer({ configured: false })).box.listening).toBe(false);
  });

  it('receipt-upload-E11: un mail de otra dirección se descarta sin leer y sin aviso; queda en la auditoría con su remitente', async () => {
    const { deliver, audit, script, pending, box } = await mailServer();
    expect(box.handlers.maxBytes).toBe(25 * 1024 * 1024);
    await deliver({ from: 'otro@example.org' });
    expect(script.inputs).toHaveLength(0);
    expect(await pending()).toEqual([]);
    expect(audit()).toEqual([
      expect.objectContaining({
        type: 'mail-discarded',
        data: { from: 'otro@example.org', reason: 'sender' },
      }),
    ]);
  });

  it('el mismo remitente se anota una vez por hora; otro remitente, aparte', async () => {
    const { deliver, audit, server, box } = await mailServer();
    await deliver({ from: 'otro@example.org' });
    await deliver({ from: 'otro@example.org' });
    await box.handlers.onMail(new TextEncoder().encode('sin cabeceras'));
    await box.handlers.onMail(new TextEncoder().encode('sin cabeceras'));
    expect(audit().map(({ data }) => data)).toEqual([
      { from: 'otro@example.org', reason: 'sender' },
      { from: null, reason: 'sender' },
    ]);
    server.clock.advance(60 * 60 * 1000);
    await deliver({ from: 'otro@example.org' });
    expect(audit()).toHaveLength(3);
  });

  it('un mail de Carlos que no firmó su dominio no se cree: «signature»', async () => {
    const { box, audit } = await mailServer();
    const unsigned = new TextDecoder()
      .decode(await signedMail())
      .replace(/DKIM-Signature:[\s\S]*?\r\n(?=[A-Z])/, '');
    await box.handlers.onMail(new TextEncoder().encode(unsigned));
    expect(audit().map(({ data }) => data)).toEqual([{ from: ownerAddress, reason: 'signature' }]);
  });

  it('uno de más de 25 MB se tira sin bajarlo; las fallas del buzón se anotan, una por hora', async () => {
    const { box, audit } = await mailServer();
    box.handlers.onTooLarge({ from: 'otro@example.org', size: 30_000_000 });
    box.handlers.onTooLarge({ from: null, size: 30_000_000 });
    box.handlers.onError(new Error('se cortó'));
    box.handlers.onError('otra cosa');
    expect(audit().map(({ type, data }) => ({ type, data }))).toEqual([
      {
        type: 'mail-discarded',
        data: { from: 'otro@example.org', reason: 'too-large', size: 30_000_000 },
      },
      { type: 'mail-discarded', data: { from: null, reason: 'too-large', size: 30_000_000 } },
      { type: 'mailbox-failed', data: { message: 'se cortó' } },
    ]);
  });

  it('un mail de Carlos, firmado y al buzón, pasa la verificación y no se anota', async () => {
    const { deliver, audit } = await mailServer();
    await deliver();
    expect(audit()).toEqual([]);
  });

  it('settings-E22: al guardar otra contraseña, corta la conexión y vuelve a conectar con la nueva', async () => {
    const box = testMailbox();
    const { server, put, googleProof } = await servicesServer(
      { ...servicesConfig, ...mailConfig },
      { mailbox: box.mailbox },
    );
    expect(box.accounts.map(({ password }) => password)).toEqual(['clave-de-prueba']);
    const account = {
      host: mailConfig.MAILBOX_HOST,
      user: mailConfig.MAILBOX_USER,
      receiptsAddress: mailConfig.RECEIPTS_ADDRESS,
      ownerAddress: mailConfig.OWNER_MAIL_ADDRESS,
    };
    await put('mail', { ...account, password: 'otra clave nueva', proof: await googleProof() });
    await vi.waitFor(() => expect(box.accounts).toHaveLength(2));
    expect(box.stops()).toBe(1);
    expect(box.accounts[1]?.password).toBe('otra clave nueva');
    await server.close();
  });

  it('settings-E22: si los datos quedan incompletos, corta y no vuelve a conectar hasta completarlos', async () => {
    const box = testMailbox();
    const { server, put, googleProof, settings } = await servicesServer(
      { ...servicesConfig, ...mailConfig, MAILBOX_PASSWORD: '' },
      { mailbox: box.mailbox },
    );
    expect(box.listening).toBe(false);
    const account = {
      host: mailConfig.MAILBOX_HOST,
      user: mailConfig.MAILBOX_USER,
      receiptsAddress: mailConfig.RECEIPTS_ADDRESS,
      ownerAddress: mailConfig.OWNER_MAIL_ADDRESS,
    };
    await put('mail', { ...account, password: 'la contraseña', proof: await googleProof() });
    await vi.waitFor(() => expect(box.accounts).toHaveLength(1));
    await put('mail', { ...account, password: null, proof: await googleProof() });
    await vi.waitFor(() => expect(box.stops()).toBe(1));
    expect(settings.mailbox()).toBeNull();
    expect(box.accounts).toHaveLength(1);
    await server.close();
  });
});
