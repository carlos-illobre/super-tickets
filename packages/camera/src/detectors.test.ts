// Quién busca el QR en la foto: BarcodeDetector si lee QR; si no, ZXing, que se baja recién entonces.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findQr } from './detectors.ts';

function native(hits: unknown, formats: unknown = ['qr_code']) {
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = async () =>
        formats instanceof Error ? Promise.reject(formats) : formats;
      detect = async () => (hits instanceof Error ? Promise.reject(hits) : hits);
    },
  );
}

function zxing(text: string | undefined) {
  const reset = vi.fn();
  vi.doMock('@zxing/library', () => ({
    BrowserQRCodeReader: class {
      decodeFromImageUrl = async () => {
        if (text === undefined) throw new Error('NotFoundException');
        return { getText: () => text };
      };
      reset = reset;
    },
  }));
  return reset;
}

const photo = new Blob(['foto']);

describe('el QR de una foto', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock('@zxing/library');
  });

  it('con BarcodeDetector, el texto del primer QR; sin QR, nada', async () => {
    native([{ rawValue: 'qr del ticket' }]);
    expect(await findQr(photo, 512)).toBe('qr del ticket');
    native([]);
    expect(await findQr(photo, 512)).toBeUndefined();
    native(new Error('no pudo'));
    expect(await findQr(photo, 512)).toBeUndefined();
  });

  it('donde no hay BarcodeDetector, o no lee QR, lo busca ZXing y lo cierra', async () => {
    const reset = zxing('de zxing');
    expect(await findQr(photo, 512)).toBe('de zxing');
    expect(reset).toHaveBeenCalled();
    native([], ['ean_13']);
    expect(await findQr(photo, 512)).toBe('de zxing');
    native([], new Error('no dice'));
    expect(await findQr(photo, 512)).toBe('de zxing');
    vi.stubGlobal('BarcodeDetector', class {});
    expect(await findQr(photo, 512)).toBe('de zxing');
    zxing(undefined);
    expect(await findQr(photo, 512)).toBeUndefined();
  });

  it('solo texto imprimible y hasta el largo pedido', async () => {
    native([{ rawValue: 'AB\u0007CD' }]);
    expect(await findQr(photo, 512)).toBeUndefined();
    native([{ rawValue: 'ABC‮DEF' }]);
    expect(await findQr(photo, 512)).toBeUndefined();
    native([{ rawValue: 'A'.repeat(13) }]);
    expect(await findQr(photo, 12)).toBeUndefined();
    expect(await findQr(photo, 13)).toBe('A'.repeat(13));
  });
});
