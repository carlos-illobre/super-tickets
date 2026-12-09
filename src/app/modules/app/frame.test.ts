// El marco (00 · R1.3, R1.4, R3.2, R3.5, R3.7): el menú, Inicio al abrir, la franja de sin conexión
// con la hora de lo último visto y el aviso único con «Deshacer».
import { act, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { fakeServer } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';

afterEach(() => vi.useRealTimers());

describe('el menú', () => {
  it('app-E01: al entrar se ve Inicio, aunque la dirección fuera otra, con su destino marcado', async () => {
    history.replaceState(null, '', '/more');
    await openSignedIn();
    expect(location.pathname).toBe('/');
    expect(frameKit.screen()).toBe('Inicio');
    expect(frameKit.tabs()).toEqual([
      { name: 'Inicio', current: true },
      { name: 'Compras', current: false },
      { name: 'Gastos', current: false },
      { name: 'Productos', current: false },
      { name: 'Más', current: false },
    ]);
  });

  it('una dirección que no existe muestra Inicio', async () => {
    await openSignedIn();
    const { router } = await import('../../platform/router.ts');
    act(() => router.navigate('/no-existe'));
    expect(frameKit.screen()).toBe('Inicio');
  });

  it('lleva a Más y vuelve a Inicio; «atrás» del navegador también', async () => {
    await openSignedIn();
    await frameKit.go('Más');
    expect(frameKit.screen()).toBe('Más');
    expect(frameKit.tabs()[4]).toEqual({ name: 'Más', current: true });
    await frameKit.go('Inicio');
    expect(frameKit.screen()).toBe('Inicio');
    await frameKit.go('Más');
    act(() => {
      history.back();
    });
    await waitFor(() => expect(frameKit.screen()).toBe('Inicio'));
  });
});

describe('sin conexión con la aplicación abierta', () => {
  it('app-E18: arriba dice «Sin conexión» y la hora de lo último visto; app-E07: al volver se va y se actualiza sola', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-08T13:45:00Z'));
    const server = fakeServer();
    await openSignedIn();
    expect(frameKit.offline()).toBeNull();
    act(() => server.goOffline());
    expect(frameKit.offline()).toBe('Sin conexión · Última actualización: hoy 10:45');
    const before = server.asked().length;
    act(() => server.goOnline());
    expect(frameKit.offline()).toBeNull();
    await waitFor(() => expect(server.asked().slice(before)).toEqual(['GET /api/home']));
  });

  it('de otro día, la franja dice la fecha', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-08T13:45:00Z'));
    const server = fakeServer();
    await openSignedIn();
    vi.setSystemTime(new Date('2026-12-09T13:45:00Z'));
    act(() => server.goOffline());
    expect(frameKit.offline()).toBe('Sin conexión · Última actualización: 08/12 10:45');
  });
});

describe('el aviso', () => {
  it('app-E08: «Deshacer» deja el cambio como estaba; app-E09: uno nuevo reemplaza al anterior', async () => {
    await openSignedIn();
    const { notices } = await import('../../platform/notices.ts');
    const first = vi.fn();
    const second = vi.fn();
    act(() => notices.notify('Primer cambio', { label: 'Deshacer', run: first }));
    expect(frameKit.notice()).toBe('Primer cambio');
    act(() => notices.notify('Segundo cambio', { label: 'Deshacer', run: second }));
    expect(frameKit.notice()).toBe('Segundo cambio');
    await frameKit.undo();
    expect([first, second].map((undo) => undo.mock.calls.length)).toEqual([0, 1]);
    expect(frameKit.notice()).toBeNull();
  });
});
