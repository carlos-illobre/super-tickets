// La cámara sin la del navegador: el visor que no tiene permiso, el QR buscado en la foto entera y el
// achique con el lado más largo pedido.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type CameraDevice, createCamera } from './camera.ts';
import type { Opened } from './shrink.ts';

function opened(width: number, height: number): Opened & { sizes: number[][] } {
  const sizes: number[][] = [];
  return {
    width,
    height,
    sizes,
    async encode(w, h, quality) {
      sizes.push([w, h, quality]);
      return new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1])]);
    },
    close: vi.fn(),
  };
}

function device(photo: Opened | undefined): CameraDevice {
  return {
    start: vi.fn(async () => ({ take: async () => new Blob(['foto']), stop: () => {} })),
    open: vi.fn(async () => photo),
  };
}

const options = { maxSide: 2576, quality: 0.85, qrMaxLength: 512 };

describe('la cámara', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sin cámara o sin permiso, el visor dice que no', async () => {
    const camera = createCamera({
      ...options,
      device: { start: async () => Promise.reject(new Error('NotAllowedError')), open: vi.fn() },
    });
    expect(await camera.start(document.createElement('video'))).toBe('denied');
    const working = createCamera({ ...options, device: device(undefined) });
    const viewfinder = await working.start(document.createElement('video'));
    expect(viewfinder).not.toBe('denied');
  });

  it('busca el QR en la foto entera y la achica a 2576 px de lado, en JPEG 0,85', async () => {
    const detect = vi.fn(async () => [{ rawValue: 'https://www.afip.gob.ar/fe/qr/?p=abc' }]);
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static getSupportedFormats = async () => ['qr_code'];
        detect = detect;
      },
    );
    const photo = opened(3472, 4624);
    const camera = createCamera({ ...options, device: device(photo) });
    const whole = new Blob(['foto entera']);
    const prepared = await camera.prepare(whole);
    expect(detect).toHaveBeenCalledWith(whole);
    expect(prepared?.qrText).toBe('https://www.afip.gob.ar/fe/qr/?p=abc');
    expect(prepared?.bytes).toEqual(new Uint8Array([0xff, 0xd8, 0xff, 1]));
    expect(photo.sizes).toEqual([[1934, 2576, 0.85]]);
    expect(photo.close).toHaveBeenCalled();
  });

  it('una foto que el navegador no puede abrir o dibujar no sirve', async () => {
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static getSupportedFormats = async () => ['qr_code'];
        detect = async () => [];
      },
    );
    const unopened = createCamera({ ...options, device: device(undefined) });
    expect(await unopened.prepare(new Blob(['x']))).toBeUndefined();
    const photo = { ...opened(10, 10), encode: async () => null };
    const undrawn = createCamera({ ...options, device: device(photo) });
    expect(await undrawn.prepare(new Blob(['x']))).toBeUndefined();
    expect(photo.close).toHaveBeenCalled();
  });
});
