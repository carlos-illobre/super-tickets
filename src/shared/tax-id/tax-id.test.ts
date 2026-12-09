// El CUIT y su dígito verificador (02 · R3.6).
import { describe, expect, it } from 'vitest';
import { formatTaxId, isValidTaxId, parseTaxId } from './index.ts';

describe('el CUIT', () => {
  it('acepta el CUIT de Diarco, con guiones o sin ellos', () => {
    expect(isValidTaxId('30607371799')).toBe(true);
    expect(parseTaxId('30-60737179-9')).toBe('30607371799');
    expect(parseTaxId(' 30 60737179 9 ')).toBe('30607371799');
    // Cuando la cuenta da 11, el dígito es 0.
    expect(isValidTaxId('20000000060')).toBe(true);
    expect(isValidTaxId('20000000061')).toBe(false);
  });

  it('receipt-reader-E15: un CUIT con un dígito cambiado se toma como no leído', () => {
    expect(isValidTaxId('30607371789')).toBe(false);
    expect(parseTaxId('30-60737178-9')).toBeUndefined();
  });

  it('no inventa: lo que no tiene 11 dígitos no es un CUIT', () => {
    for (const text of ['', '3060737179', '306073717990', 'CUIT 30607371799', '3060737179x'])
      expect(parseTaxId(text)).toBeUndefined();
  });

  it('un dígito verificador que daría 10 no existe', () => {
    // 20-00000001-?: la cuenta da 10, que ningún CUIT válido tiene.
    for (let digit = 0; digit <= 9; digit++) expect(isValidTaxId(`2000000001${digit}`)).toBe(false);
  });

  it('se muestra con sus guiones', () => {
    expect(formatTaxId('30607371799')).toBe('30-60737179-9');
  });
});
