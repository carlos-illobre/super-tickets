// Este dispositivo: su identificador, que queda guardado, y su nombre para la lista de celulares con
// la huella (01 · R4.1).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deviceId, deviceName } from './device.ts';

const userAgent = (value: string, model?: string) =>
  vi.stubGlobal('navigator', {
    userAgent: value,
    ...(model === undefined
      ? {}
      : { userAgentData: { getHighEntropyValues: async () => ({ model }) } }),
  });

afterEach(() => vi.unstubAllGlobals());

describe('el dispositivo', () => {
  it('se inventa su identificador la primera vez y después usa el mismo', () => {
    const first = deviceId();
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(deviceId()).toBe(first);
  });

  it('se llama como su modelo si el navegador lo dice; si no, por su tipo', async () => {
    userAgent('Mozilla/5.0 (Linux; Android 10; K)', ' moto g84 5G ');
    expect(await deviceName()).toBe('moto g84 5G');
    userAgent('Mozilla/5.0 (Linux; Android 10; K)', '');
    expect(await deviceName()).toBe('Android');
    userAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    expect(await deviceName()).toBe('iPhone');
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
      userAgentData: { getHighEntropyValues: () => Promise.reject(new Error('no')) },
    });
    expect(await deviceName()).toBe('Celular');
  });
});
