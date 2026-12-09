// Antes de cada archivo de pruebas de la aplicación: lo que le falta al navegador simulado, y que
// cada prueba arranque con la página vacía, sin tema elegido y sin nada visto.
import { cleanup } from '@testing-library/preact';
import { afterEach, beforeEach, vi } from 'vitest';
import { lastSeen } from '../platform/last-seen.ts';
import { fakeServer } from './server.ts';

// happy-dom no tiene attachInternals, que <selector-nocturno> usa solo para valer en un formulario
// (setFormValue): alcanza con uno que no hace nada.
HTMLElement.prototype.attachInternals ??= () =>
  ({ setFormValue: () => undefined }) as unknown as ElementInternals;

// La página del marco de Google es una vacía: la prueba hace de marco.
type HappyDom = {
  settings: {
    enableIframePageLoading: boolean;
    fetch: { interceptor: { beforeAsyncRequest(): Promise<Response> } | null };
  };
};
const { settings } = (window as unknown as { happyDOM: HappyDom }).happyDOM;
settings.enableIframePageLoading = true;
settings.fetch.interceptor = {
  beforeAsyncRequest: async () => new Response('<!doctype html><title>Google</title>'),
};

// Sin servidor de verdad: cada prueba empieza con el de prueba, que contesta como al entrar; la que
// necesita otra cosa arma el suyo.
beforeEach(() => {
  fakeServer();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  lastSeen.clear();
  document.documentElement.removeAttribute('data-theme');
});
