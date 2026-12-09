// Los nombres de los descuentos se comparan sin mayúsculas, acentos, espacios ni signos (ADR-009).
import { describe, expect, it } from 'vitest';
import { sameName } from './compare.ts';

describe('los nombres al comparar', () => {
  it('«| 15% Billeteras Virtuales |» es «15 % billeteras virtuales»; uno no leído, nada', () => {
    expect(sameName('| 15% Billeteras Virtuales |')).toBe(sameName('15 % billeteras virtuales'));
    expect(sameName('Cortes Selección')).toBe(sameName('cortes seleccion'));
    expect(sameName(null)).toBeNull();
  });
});
