// La cámara de prueba (ADR-006): lo que haría el navegador del celular, sin cámara. `answer` dice si
// se da permiso; cada foto sacada es un JPEG de mentira con su número, y `qr` es lo que lee
// BarcodeDetector en la foto entera.
import type { CameraDevice, Opened } from '@carlos-illobre/camera';
import { vi } from 'vitest';

// Abrir la foto: el JPEG achicado dice de qué foto salió.
async function open(photo: Blob): Promise<Opened> {
  const text = await photo.text();
  return {
    width: 3472,
    height: 4624,
    encode: async () => new Blob([`jpeg de ${text}`]),
    close: () => {},
  };
}

function stubBarcodeDetector(qr: string | undefined) {
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = async () => ['qr_code'];
      detect = async () => (qr ? [{ rawValue: qr }] : []);
    },
  );
}

export function fakeCamera({ allowed = true, qr = undefined as string | undefined } = {}) {
  let taken = 0;
  const stops = vi.fn();
  const starts = vi.fn();
  const fails = { next: false };
  // Mientras se pide el permiso: la cámara llega recién cuando la prueba la suelta.
  let held: Promise<void> | undefined;
  const device: CameraDevice = {
    async start() {
      starts();
      await held;
      if (!allowed) throw new DOMException('sin permiso', 'NotAllowedError');
      return {
        take: async () => {
          if (fails.next) {
            fails.next = false;
            throw new Error('no se pudo');
          }
          taken += 1;
          return new Blob([`foto ${taken}`]);
        },
        stop: stops,
      };
    },
    open,
  };
  vi.doMock('@carlos-illobre/camera/device', () => ({ browserCamera: device }));
  stubBarcodeDetector(qr);
  return {
    // Cuántas veces se prendió y se apagó el visor.
    started: () => starts.mock.calls.length,
    stopped: () => stops.mock.calls.length,
    // La próxima vez, la cámara tarda en llegar hasta `release()`.
    hold() {
      const { promise, resolve } = Promise.withResolvers<void>();
      held = promise;
      return resolve;
    },
    // La próxima foto falla.
    failNext() {
      fails.next = true;
    },
  };
}
