// El código de barras o el código interno del comercio (02 · R4.5).
import { describe, expect, it } from 'vitest';
import { classifyCode } from './index.ts';

describe('el código de un renglón', () => {
  it('receipt-reader-E21: 7790895000997 es un código de barras; 17637, un código interno', () => {
    expect(classifyCode('7790895000997')).toEqual({ kind: 'barcode', code: '7790895000997' });
    expect(classifyCode('17637')).toEqual({ kind: 'internal', code: '17637' });
  });

  it('los otros códigos de Diarco son de barras', () => {
    for (const code of ['8445291121904', '7790742348302', '7798182430182'])
      expect(classifyCode(code).kind).toBe('barcode');
  });

  it('con 12 dígitos (UPC) se guarda como 13 con un 0 adelante; con 8 (EAN-8), igual', () => {
    expect(classifyCode('036000291452')).toEqual({ kind: 'barcode', code: '0036000291452' });
    expect(classifyCode('96385074')).toEqual({ kind: 'barcode', code: '96385074' });
  });

  it('con el dígito verificador mal, o con otro largo, es un código interno', () => {
    expect(classifyCode('7790895000998')).toEqual({ kind: 'internal', code: '7790895000998' });
    expect(classifyCode('1234567890')).toEqual({ kind: 'internal', code: '1234567890' });
    expect(classifyCode(' 17637 ')).toEqual({ kind: 'internal', code: '17637' });
    expect(classifyCode('A-17')).toEqual({ kind: 'internal', code: 'A-17' });
  });
});
