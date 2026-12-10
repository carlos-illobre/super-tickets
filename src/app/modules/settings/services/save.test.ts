// Guardar un servicio (08 · R7.5, R7.6, R7.9; 01 · R3.5): valida, pide la huella o, sin huella,
// Google, manda todo el servicio junto y avisa; cancelado o rechazado, no se guarda.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { fakePasskey } from '../../../testing/devices.ts';
import type { Route } from '../../../testing/server.ts';
import { servicesAnswer, settingsAnswer, settingsPath } from '../../../testing/settings.ts';
import { frameKit } from '../../../views/standard/app/frame-kit.ts';
import { servicesKit as kit } from '../../../views/standard/settings/services-kit.ts';
import { fromServer, openServices } from './services.test.ts';

const withPasskey: Record<string, Route> = {
  'POST /api/sign-in/confirm-options': [200, { passkey: { options: { challenge: 'desafío' } } }],
};
const withoutPasskey: Record<string, Route> = {
  'POST /api/sign-in/confirm-options': [200, { passkey: null }],
};
const saved: Route = [200, { ok: true }];
const passkeyProof = { passkey: { id: 'credencial', response: {} } };

describe('guardar la IA', () => {
  it('settings-E16: con la huella, guarda la clave y el modelo, avisa y se ve guardada', async () => {
    fakePasskey();
    const server = await openServices(fromServer, {
      ...withPasskey,
      'PUT /api/settings/services/ai': saved,
    });
    await kit.open('La IA que lee los tickets');
    await kit.type('Clave de Anthropic', ' sk-ant-nueva-clave-xk9Q ');
    await kit.chooseModel('Sonnet 5.5');
    const after = servicesAnswer({
      ...fromServer,
      ai: {
        apiKey: { last4: 'xk9Q', source: 'app' },
        model: { value: 'claude-sonnet-5-5', source: 'app' },
      },
    });
    server.set(`GET ${settingsPath}`, [200, settingsAnswer({ services: after })]);
    await kit.save();
    await waitFor(() => expect(frameKit.notice()).toBe('Se guardó la IA'));
    expect(kit.isOpen()).toBe(false);
    expect(
      server.calls.find(({ route }) => route === 'PUT /api/settings/services/ai')?.body,
    ).toEqual({
      model: 'claude-sonnet-5-5',
      apiKey: 'sk-ant-nueva-clave-xk9Q',
      proof: passkeyProof,
    });
    await waitFor(() =>
      expect(kit.rows()[0]?.[1]).toBe(
        'Clave: configurada, termina en …xk9Q · guardado en la aplicación',
      ),
    );
  });

  it('settings-E17: si cancela la huella, no se guarda y lo dice', async () => {
    fakePasskey({ answer: 'cancel' });
    const server = await openServices(fromServer, withPasskey);
    await kit.open('La IA que lee los tickets');
    await kit.type('Clave de Anthropic', 'sk-ant-nueva');
    await kit.save();
    await waitFor(() =>
      expect(kit.error()).toBe('No se guardó: hacía falta confirmar que sos vos'),
    );
    expect(server.asked()).not.toContain('PUT /api/settings/services/ai');
    expect(kit.canSave()).toBe(true);
  });

  it('settings-E18: sin la huella, Google confirma y se guarda; cancelado, no', async () => {
    const server = await openServices(fromServer, {
      ...withoutPasskey,
      'PUT /api/settings/services/ai': saved,
    });
    await kit.open('La IA que lee los tickets');
    await kit.type('Clave de Anthropic', 'sk-ant-nueva');
    await kit.save();
    await kit.waitForConfirm();
    expect(kit.confirmText()).toBe(
      'Este celular no tiene la huella: entrá de nuevo con Google para guardar la IA.',
    );
    await kit.cancelConfirm();
    expect(kit.confirmShown()).toBe(false);
    expect(kit.error()).toBe('No se guardó: hacía falta confirmar que sos vos');
    await kit.save();
    await kit.googleConfirms('pase-nuevo');
    await waitFor(() => expect(frameKit.notice()).toBe('Se guardó la IA'));
    expect(
      server.calls.find(({ route }) => route === 'PUT /api/settings/services/ai')?.body,
    ).toEqual({
      model: 'claude-haiku-5-5',
      apiKey: 'sk-ant-nueva',
      proof: { google: 'pase-nuevo' },
    });
  });

  it('settings-E18: con otra cuenta de Google el servidor no confirma: no se guarda', async () => {
    await openServices(fromServer, {
      ...withoutPasskey,
      'PUT /api/settings/services/ai': [403, { error: 'confirmation-failed' }],
    });
    await kit.open('La IA que lee los tickets');
    await kit.save();
    await kit.googleConfirms();
    await waitFor(() =>
      expect(kit.error()).toBe('No se guardó: hacía falta confirmar que sos vos'),
    );
    expect(kit.isOpen()).toBe(true);
  });

  it('settings-E19: «Borrar la clave guardada» manda la clave en null, con la confirmación', async () => {
    fakePasskey();
    const inApp = servicesAnswer({
      ...fromServer,
      ai: { ...fromServer.ai, apiKey: { last4: 'xk9Q', source: 'app' } },
    });
    const server = await openServices(inApp, {
      ...withPasskey,
      'PUT /api/settings/services/ai': saved,
    });
    await kit.open('La IA que lee los tickets');
    await kit.clear('Borrar la clave guardada');
    await waitFor(() => expect(frameKit.notice()).toBe('Se guardó la IA'));
    expect(
      server.calls.find(({ route }) => route === 'PUT /api/settings/services/ai')?.body,
    ).toEqual({
      model: 'claude-haiku-5-5',
      apiKey: null,
      proof: passkeyProof,
    });
  });

  it('sin la clave maestra, sin conexión o si Google no anda, no se guarda y lo dice', async () => {
    fakePasskey();
    const server = await openServices(fromServer, {
      ...withPasskey,
      'PUT /api/settings/services/ai': [503, { error: 'no-master-key' }],
    });
    await kit.open('La IA que lee los tickets');
    await kit.save();
    await waitFor(() =>
      expect(kit.error()).toBe('Para guardar desde acá falta un paso en el servidor.'),
    );
    server.set('POST /api/sign-in/confirm-options', [500, { error: 'unexpected' }]);
    await kit.save();
    await waitFor(() =>
      expect(kit.error()).toBe('No se guardó: hacía falta confirmar que sos vos'),
    );
    server.set('POST /api/sign-in/confirm-options', [200, { passkey: null }]);
    server.set('POST /api/sign-in/google-nonce', [500, { error: 'unexpected' }]);
    await kit.save();
    await waitFor(() =>
      expect(kit.error()).toBe('No se guardó. Revisá la conexión y probá de nuevo.'),
    );
    expect(kit.confirmShown()).toBe(false);
    server.set(
      'POST /api/sign-in/confirm-options',
      withPasskey['POST /api/sign-in/confirm-options'] as Route,
    );
    server.set('PUT /api/settings/services/ai', 'offline');
    await kit.save();
    await waitFor(() =>
      expect(kit.error()).toBe('No se guardó. Revisá la conexión y probá de nuevo.'),
    );
    server.goOnline();
    server.set('POST /api/sign-in/confirm-options', 'offline');
    await waitFor(() => expect(kit.canSave()).toBe(true));
    await kit.save();
    await waitFor(() =>
      expect(kit.error()).toBe('No se guardó. Revisá la conexión y probá de nuevo.'),
    );
  });
});

describe('guardar el mail', () => {
  it('settings-E24: una dirección mal escrita no se guarda y lo dice al lado', async () => {
    const server = await openServices(fromServer, withPasskey);
    await kit.open('Los tickets por mail');
    await kit.type('Tu dirección, desde la que reenviás', 'carlos@');
    await kit.save();
    expect(kit.fieldError('Tu dirección, desde la que reenviás')).toBe(
      'Escribí una dirección de mail',
    );
    expect(server.asked()).not.toContain('POST /api/sign-in/confirm-options');
  });

  it('settings-E22: guarda los cinco datos con la contraseña nueva y avisa', async () => {
    fakePasskey();
    const inApp = servicesAnswer({
      ...fromServer,
      mail: { ...fromServer.mail, password: { last4: 'mnop', source: 'app' } },
    });
    const server = await openServices(inApp, {
      ...withPasskey,
      'PUT /api/settings/services/mail': saved,
    });
    await kit.open('Los tickets por mail');
    expect(kit.hasClear('Borrar la contraseña guardada')).toBe(true);
    await kit.type('Servidor de la casilla', 'IMAP.gmail.com');
    await kit.type('Contraseña de aplicación', 'abcd efgh ijkl mnop');
    await kit.save();
    await waitFor(() => expect(frameKit.notice()).toBe('Se guardaron los datos del mail'));
    expect(
      server.calls.find(({ route }) => route === 'PUT /api/settings/services/mail')?.body,
    ).toEqual({
      host: 'imap.gmail.com',
      user: 'tickets@example.net',
      receiptsAddress: 'tickets@example.net',
      ownerAddress: 'carlos@example.com',
      password: 'abcd efgh ijkl mnop',
      proof: passkeyProof,
    });
  });

  it('sin la huella, Google confirma los datos del mail; si el servidor no confirma, no se guardan', async () => {
    await openServices(fromServer, {
      ...withoutPasskey,
      'PUT /api/settings/services/mail': [403, { error: 'confirmation-failed' }],
    });
    await kit.open('Los tickets por mail');
    await kit.save();
    await kit.waitForConfirm();
    expect(kit.confirmText()).toBe(
      'Este celular no tiene la huella: entrá de nuevo con Google para guardar los datos del mail.',
    );
    await kit.googleConfirms();
    await waitFor(() =>
      expect(kit.error()).toBe('No se guardó: hacía falta confirmar que sos vos'),
    );
  });
});
