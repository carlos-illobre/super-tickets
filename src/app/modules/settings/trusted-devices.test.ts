// Los celulares con la huella en Configuración (08 · R4; 01 · R4): la lista, «Quitar» con «Deshacer»
// y «Usar la huella en este celular».
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { fakePasskey } from '../../testing/devices.ts';
import { openSignedIn } from '../../testing/open.ts';
import { fakeServer, type Routes } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { settingsKit } from '../../views/standard/settings/settings-kit.ts';

const pixel = {
  id: '11111111-1111-4111-8111-111111111111',
  deviceName: 'Pixel 8',
  createdAt: '2026-03-02',
  lastUsedAt: { date: '2026-12-08', time: '21:10' },
  isThisDevice: true,
};
const moto = {
  id: '22222222-2222-4222-8222-222222222222',
  deviceName: 'Moto G54',
  createdAt: '2026-08-14',
  lastUsedAt: { date: '2026-11-29', time: '09:00' },
  isThisDevice: false,
};
const listOf = (trustedDevices: unknown[], canTrustThisDevice = false) => ({
  today: '2026-12-08',
  canTrustThisDevice,
  trustedDevices,
});
const path = '/api/sign-in/trusted-devices';

async function openSettings(routes: Routes, options: { phone?: boolean } = {}) {
  const server = fakeServer(routes);
  await openSignedIn(options);
  await frameKit.go('Más');
  await frameKit.openSettings();
  return server;
}

describe('los celulares con la huella', () => {
  it('muestra cada uno con cuándo se habilitó y cuándo se usó; «este» marca este celular', async () => {
    await openSettings({ [`GET ${path}`]: [200, listOf([pixel, moto])] });
    await settingsKit.waitForList();
    expect(frameKit.screen()).toBe('Configuración');
    expect(frameKit.tabs()[1]).toEqual({ name: 'Más', current: true });
    expect(settingsKit.devices()).toEqual([
      'Pixel 8esteHabilitado el 02/03/2026Último uso: hoy, 21:10',
      'Moto G54Habilitado el 14/08/2026Último uso: 29/11/2026',
    ]);
    await settingsKit.back();
    await waitFor(() => expect(frameKit.screen()).toBe('Más'));
  });

  it('sign-in-E11: quitar uno lo saca de la lista con «Deshacer»; el otro sigue', async () => {
    const server = await openSettings({
      [`GET ${path}`]: [200, listOf([pixel, moto])],
      [`DELETE ${path}/${moto.id}`]: [200, { undoUntil: '2026-12-08T15:01:00.000Z' }],
      [`POST ${path}/${moto.id}/restore`]: [200, { ok: true }],
    });
    await settingsKit.waitForList();
    server.set(`GET ${path}`, [200, listOf([pixel])]);
    await settingsKit.remove('Moto G54');
    await waitFor(() => expect(frameKit.notice()).toBe('Se quitó la huella de Moto G54'));
    expect(settingsKit.devices()).toHaveLength(1);
    expect(settingsKit.devices()[0]).toMatch(/^Pixel 8/);
    server.set(`GET ${path}`, [200, listOf([pixel, moto])]);
    await frameKit.undo();
    await waitFor(() => expect(settingsKit.devices()).toHaveLength(2));
    expect(server.asked()).toContain(`POST ${path}/${moto.id}/restore`);
  });

  it('si el servidor no lo quita, la lista queda igual y no hay aviso', async () => {
    await openSettings({
      [`GET ${path}`]: [200, listOf([moto])],
      [`DELETE ${path}/${moto.id}`]: [404, { error: 'not-found' }],
    });
    await settingsKit.waitForList();
    await settingsKit.remove('Moto G54');
    expect(frameKit.notice()).toBeNull();
    expect(settingsKit.devices()).toHaveLength(1);
  });

  it('sin ninguno, dice «Ningún celular entra con la huella.»', async () => {
    await openSettings({ [`GET ${path}`]: [200, listOf([])] });
    await settingsKit.waitForList();
    expect(settingsKit.devices()).toEqual(['Ningún celular entra con la huella.']);
  });

  it('sin conexión, «Quitar» y «Usar la huella en este celular» quedan apagados', async () => {
    fakePasskey();
    const server = await openSettings(
      { [`GET ${path}`]: [200, listOf([moto], true)] },
      { phone: true },
    );
    await settingsKit.waitForList();
    await waitFor(() => expect(settingsKit.canTrustHere()).toBe('sí'));
    act(() => server.goOffline());
    expect(settingsKit.canRemove('Moto G54')).toBe(false);
    expect(settingsKit.canTrustHere()).toBe('apagado');
  });

  it('si no pudo traer la lista, dice qué pasó y «Reintentar» la trae', async () => {
    const server = await openSettings({ [`GET ${path}`]: [500, { error: 'internal' }] });
    await waitFor(() => expect(settingsKit.failed()).toBe(true));
    server.set(`GET ${path}`, [200, listOf([moto])]);
    await settingsKit.retry();
    await settingsKit.waitForList();
    expect(settingsKit.devices()).toHaveLength(1);
  });
});

describe('usar la huella en este celular', () => {
  const trustRoutes: Routes = {
    [`GET ${path}`]: [200, listOf([], true)],
    [`POST ${path}/register-options`]: [200, { challenge: 'desafio' }],
    [`POST ${path}`]: [200, { ok: true }],
  };

  it('en un celular que puede y no la tiene, la habilita', async () => {
    const passkey = fakePasskey();
    const server = await openSettings(trustRoutes, { phone: true });
    await settingsKit.waitForList();
    expect(settingsKit.canTrustHere()).toBe('sí');
    server.set(`GET ${path}`, [200, listOf([pixel])]);
    await settingsKit.trustHere();
    await waitFor(() => expect(frameKit.notice()).toBe('Huella habilitada en este celular'));
    expect(passkey.asked()).toBe(1);
    await waitFor(() => expect(settingsKit.canTrustHere()).toBe('no'));
  });

  it('si cancela la huella, no pasa nada', async () => {
    fakePasskey({ answer: 'cancel' });
    await openSettings(trustRoutes, { phone: true });
    await settingsKit.waitForList();
    await settingsKit.trustHere();
    expect(frameKit.notice()).toBeNull();
    expect(settingsKit.canTrustHere()).toBe('sí');
  });

  it('en la computadora no se ofrece', async () => {
    fakePasskey();
    await openSettings(trustRoutes);
    await settingsKit.waitForList();
    expect(settingsKit.canTrustHere()).toBe('no');
  });
});
