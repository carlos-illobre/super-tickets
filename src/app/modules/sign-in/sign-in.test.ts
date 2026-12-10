// Entrar (01 · R1, R2, R3.1): con la huella del celular sin tocar nada, con Google, solo la cuenta de
// Carlos, sin conexión no, y «¿Usar la huella?» una vez después de Google en un celular.
import { screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { fakePasskey } from '../../testing/devices.ts';
import { openApp } from '../../testing/open.ts';
import { fakeServer, type Routes } from '../../testing/server.ts';
import { signInKit } from '../../views/standard/sign-in/sign-in-kit.ts';

const options = { challenge: 'desafio', rpId: 'super-tickets.test' };
const withPasskey: Routes = { 'POST /api/sign-in/start': [200, { passkey: { options } }] };
const home = () => screen.findByRole('main', { name: 'Inicio' });

describe('entrar con la huella', () => {
  it('sign-in-E01: con la huella habilitada se pide sin tocar nada y con ella ve Inicio', async () => {
    const server = fakeServer({ ...withPasskey, 'POST /api/sign-in/passkey': [200, { ok: true }] });
    const passkey = fakePasskey();
    await openApp({ phone: true });
    await home();
    expect(passkey.asked()).toBe(1);
    expect(server.calls.at(-1)?.body).toMatchObject({ response: { id: 'credencial' } });
  });

  it('sign-in-E02: si cancela la huella, quedan «Usar la huella» y «Entrar con Google»', async () => {
    const server = fakeServer({ ...withPasskey, 'POST /api/sign-in/passkey': [200, { ok: true }] });
    const passkey = fakePasskey({ answer: 'cancel' });
    await openApp({ phone: true });
    await signInKit.waitForWays();
    expect(signInKit.ways()).toEqual({ passkey: true, google: true });
    passkey.answer('ok');
    await signInKit.usePasskey();
    await home();
    expect(server.asked().filter((route) => route.endsWith('/start'))).toHaveLength(2);
  });

  it('una huella que el servidor no acepta deja elegir otra vez', async () => {
    fakeServer({ ...withPasskey, 'POST /api/sign-in/passkey': [401, { error: 'passkey-failed' }] });
    fakePasskey();
    await openApp({ phone: true });
    await signInKit.waitForWays();
    expect(signInKit.ways()).toEqual({ passkey: true, google: true });
  });

  it('sign-in-E13: sin conexión dice que hace falta, sin pedir la huella, y «Reintentar»', async () => {
    const server = fakeServer({ ...withPasskey, 'POST /api/sign-in/passkey': [200, { ok: true }] });
    const passkey = fakePasskey();
    server.goOffline();
    await openApp({ phone: true });
    await waitFor(() => expect(signInKit.status()).toBe('Hace falta conexión para entrar'));
    expect(passkey.asked()).toBe(0);
    expect(signInKit.ways().google).toBe(false);
    server.goOnline();
    await signInKit.retry();
    await home();
  });

  it('si la conexión se corta al mandar la huella, dice que hace falta', async () => {
    fakeServer({ ...withPasskey, 'POST /api/sign-in/passkey': 'offline' });
    fakePasskey();
    await openApp({ phone: true });
    await waitFor(() => expect(signInKit.status()).toBe('Hace falta conexión para entrar'));
  });
});

describe('entrar con Google', () => {
  it('si el servidor no deja preguntar por la huella (demasiados intentos), queda Google', async () => {
    fakeServer({ 'POST /api/sign-in/start': [429, { error: 'too-many-requests' }] });
    await openApp({ phone: true });
    await signInKit.waitForWays();
    expect(signInKit.ways()).toEqual({ passkey: false, google: true });
    signInKit.googleReady();
    signInKit.googleDrawn();
  });

  it('el conductor avisa si no está el botón de Google', async () => {
    expect(signInKit.googleFails).toThrow('No está el botón de Google');
  });

  it('sign-in-E07: en la computadora solo con Google, y no se ofrece la huella', async () => {
    const server = fakeServer({ 'POST /api/sign-in/google': [200, { offerPasskey: true }] });
    fakePasskey();
    await openApp();
    await signInKit.waitForWays();
    expect(signInKit.ways()).toEqual({ passkey: false, google: true });
    await signInKit.googleSignsIn('pase');
    await home();
    expect(signInKit.offer()).toBe(false);
    expect(server.calls.find(({ route }) => route.endsWith('/google'))?.body).toMatchObject({
      credential: 'pase',
    });
  });

  it('R3.1: al abrir siempre pide entrar, aunque el navegador tenga una sesión de antes', async () => {
    const server = fakeServer();
    await openApp();
    await signInKit.waitForWays();
    expect(signInKit.isShown()).toBe(true);
    expect(server.asked()).toEqual(['POST /api/sign-in/start', 'POST /api/sign-in/google-nonce']);
  });

  it('sign-in-E05: otra cuenta ve «Esta cuenta no puede entrar a Super Tickets» y nada más', async () => {
    const server = fakeServer({ 'POST /api/sign-in/google': [403, { error: 'not-allowed' }] });
    await openApp();
    await signInKit.googleSignsIn();
    await waitFor(() =>
      expect(signInKit.alert()).toBe('Esta cuenta no puede entrar a Super Tickets'),
    );
    expect(signInKit.isShown()).toBe(true);
    await waitFor(() =>
      expect(server.asked().filter((route) => route.endsWith('/google-nonce'))).toHaveLength(2),
    );
  });

  it('un pase que no sirve pide un nonce nuevo; sin Google cargado, hace falta conexión', async () => {
    const server = fakeServer({ 'POST /api/sign-in/google': [401, { error: 'google-failed' }] });
    await openApp();
    await signInKit.googleSignsIn();
    await waitFor(() =>
      expect(server.asked().filter((route) => route.endsWith('/google-nonce'))).toHaveLength(2),
    );
    expect(signInKit.alert()).toBeNull();
    signInKit.googleFails();
    await waitFor(() => expect(signInKit.status()).toBe('Hace falta conexión para entrar'));
  });

  it('si se corta la conexión al pedir el nonce o al mandar el pase, hace falta conexión', async () => {
    const server = fakeServer({
      'POST /api/sign-in/google-nonce': [429, { error: 'too-many-requests' }],
    });
    await openApp();
    await waitFor(() => expect(signInKit.status()).toBe('Hace falta conexión para entrar'));
    server.set('POST /api/sign-in/google-nonce', [200, { nonce: 'n', clientId: 'c' }]);
    await signInKit.retry();
    server.set('POST /api/sign-in/google', 'offline');
    await signInKit.googleSignsIn();
    await waitFor(() => expect(signInKit.status()).toBe('Hace falta conexión para entrar'));
  });
});

describe('¿Usar la huella en este celular?', () => {
  const offers: Routes = {
    'POST /api/sign-in/google': [200, { offerPasskey: true }],
    'POST /api/sign-in/trusted-devices/register-options': [200, { challenge: 'c' }],
    'POST /api/sign-in/trusted-devices': [200, { ok: true }],
  };

  it('sign-in-E03: en un celular nuevo entra con Google, ve Inicio y se le ofrece la huella', async () => {
    const server = fakeServer(offers);
    fakePasskey();
    await openApp({ phone: true });
    await signInKit.googleSignsIn();
    await waitFor(() => expect(signInKit.offer()).toBe(true));
    await signInKit.acceptOffer();
    await home();
    expect(await screen.findByText('Huella habilitada en este celular')).toBeTruthy();
    expect(server.calls.find(({ route }) => route.endsWith('/register-options'))?.body).toEqual({
      deviceId: expect.any(String),
      deviceName: 'Celular',
    });
  });

  it('si cancela la huella al habilitarla, la pregunta sigue', async () => {
    fakeServer(offers);
    const passkey = fakePasskey({ answer: 'cancel' });
    await openApp({ phone: true });
    await signInKit.googleSignsIn();
    await waitFor(() => expect(signInKit.offer()).toBe(true));
    await signInKit.acceptOffer();
    await waitFor(() => expect(passkey.asked()).toBe(1));
    expect(signInKit.offer()).toBe(true);
  });

  it('sign-in-E04: con «Ahora no», al volver a entrar con Google no se ofrece de nuevo', async () => {
    fakeServer(offers);
    fakePasskey();
    await openApp({ phone: true });
    await signInKit.googleSignsIn();
    await waitFor(() => expect(signInKit.offer()).toBe(true));
    await signInKit.declineOffer();
    await home();
    await openApp({ phone: true });
    await signInKit.googleSignsIn();
    await home();
    expect(signInKit.offer()).toBe(false);
  });

  it('si el servidor no da las opciones de la huella, la pregunta sigue', async () => {
    fakeServer({
      ...offers,
      'POST /api/sign-in/trusted-devices/register-options': [403, { error: 'google-required' }],
    });
    const passkey = fakePasskey();
    await openApp({ phone: true });
    await signInKit.googleSignsIn();
    await waitFor(() => expect(signInKit.offer()).toBe(true));
    await signInKit.acceptOffer();
    expect(passkey.asked()).toBe(0);
    expect(signInKit.offer()).toBe(true);
  });

  it('en un celular sin huella posible no se ofrece', async () => {
    fakeServer(offers);
    fakePasskey({ available: false });
    await openApp({ phone: true });
    await signInKit.googleSignsIn();
    await home();
    expect(signInKit.offer()).toBe(false);
  });
});
