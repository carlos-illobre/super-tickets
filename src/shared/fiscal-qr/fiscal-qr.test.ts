// Leer el texto del QR fiscal (02 · R2; ADR-011): una dirección de la AFIP con un JSON en base64.
import { describe, expect, it } from 'vitest';
import { parseFiscalQr } from './index.ts';

const diarco = {
  ver: 1,
  fecha: '2026-12-06',
  cuit: 30607371799,
  ptoVta: 2809,
  tipoCmp: 6,
  nroCmp: 202637,
  importe: 77082.15,
  moneda: 'PES',
  ctz: 1,
  tipoDocRec: 99,
  nroDocRec: 0,
  tipoCodAut: 'E',
  codAut: 76493108453927,
};
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// La base64 estándar, con relleno, de un texto ASCII (en `src/shared` no hay `btoa` ni `Buffer`).
function base64(text: string): string {
  const bits = [...text]
    .map((letter) => letter.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('');
  const letters = (bits.match(/.{1,6}/g) ?? []).map(
    (six) => alphabet[parseInt(six.padEnd(6, '0'), 2)],
  );
  return letters.join('').padEnd(Math.ceil(letters.length / 4) * 4, '=');
}
const encode = (data: unknown) => base64(JSON.stringify(data));
const qrOf = (data: unknown, base = 'https://www.afip.gob.ar/fe/qr/') =>
  `${base}?p=${encode(data)}`;

describe('el QR fiscal', () => {
  it('receipt-reader-E01: da el CUIT, la fecha, el número y el total del ticket de Diarco', () => {
    expect(parseFiscalQr(qrOf(diarco))).toEqual({
      taxId: '30607371799',
      date: '2026-12-06',
      receiptNumber: '02809-00202637',
      totalCents: 7_708_215,
    });
  });

  it('acepta la base64 sin relleno o con los signos de las direcciones, y la de ARCA', () => {
    const plain = encode({ ...diarco, importe: 1234.5 });
    const urlSafe = plain.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const read = parseFiscalQr(`https://serviciosweb.arca.gob.ar/fe/qr/?p=${urlSafe}`);
    expect(read?.totalCents).toBe(123_450);
  });

  it('receipt-reader-E07: un QR que no es fiscal, o no se entiende, se ignora', () => {
    const unread = [
      '',
      'hola',
      `https://example.com/fe/qr/?p=${encode(diarco)}`,
      `https://www.afip.gob.ar.example.com/fe/qr/?p=${encode(diarco)}`,
      'https://www.afip.gob.ar/fe/qr/',
      'https://www.afip.gob.ar/fe/qr/?p=%%%',
      'https://www.afip.gob.ar/fe/qr/?p=no*base64',
      'https://www.afip.gob.ar/fe/qr/?x=1',
      'https://www.afip.gob.ar/fe/qr/?p=A',
      `https://www.afip.gob.ar/fe/qr/?p=${base64('no es json')}`,
      qrOf({ ...diarco, cuit: 30607371789 }),
      qrOf({ ...diarco, fecha: '06/12/2026' }),
      qrOf({ ...diarco, importe: 'mucho' }),
      qrOf({ ...diarco, nroCmp: -1 }),
      `https://www.afip.gob.ar/fe/qr/?p=${'A'.repeat(600)}`,
    ];
    for (const text of unread) expect(parseFiscalQr(text)).toBeNull();
  });
});
