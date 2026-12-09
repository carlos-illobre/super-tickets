// Tomar la versión nueva al abrir (00 · R1.5; ADR-005).
import { describe, expect, it, vi } from 'vitest';
import { startWorker } from './install.ts';

const workers = (waiting: { postMessage(message: unknown): void } | null) => ({
  getRegistration: async () => ({ waiting }) as unknown as ServiceWorkerRegistration,
  addEventListener: vi.fn(),
  register: vi.fn(async () => ({}) as ServiceWorkerRegistration),
});

describe('al abrir la aplicación', () => {
  it('app-E05: si hay una versión nueva esperando, la toma antes de mostrar nada', async () => {
    const container = workers({ postMessage: vi.fn() });
    expect(await startWorker(container, vi.fn())).toBe(true);
    expect(container.register).not.toHaveBeenCalled();
  });

  it('si no hay, registra el service worker para que el navegador busque una y sigue', async () => {
    const container = workers(null);
    expect(await startWorker(container, vi.fn())).toBe(false);
    expect(container.register).toHaveBeenCalledWith('/sw.js', { type: 'module' });
    container.register.mockRejectedValueOnce(new Error('no se puede'));
    expect(await startWorker(container, vi.fn())).toBe(false);
  });

  it('sin service worker (en desarrollo o un navegador que no lo tiene), sigue igual', async () => {
    expect(await startWorker(undefined, vi.fn())).toBe(false);
  });
});
