// Normalizar textos para comparar y buscar (05 · R2.2).
import { describe, expect, it } from 'vitest';
import { normalizeText } from './index.ts';

describe('normalizeText', () => {
  it('sin mayúsculas, acentos ni espacios de más', () => {
    expect(normalizeText('  Leche   LS Ultra ')).toBe('leche ls ultra');
    expect(normalizeText('Cacao NESQUIK Ñandú')).toBe('cacao nesquik nandu');
  });

  it('las abreviaturas comunes se escriben enteras: «Av.» es «Avenida»', () => {
    expect(normalizeText('Av. San Martín 546')).toBe(normalizeText('Avenida San Martin 546'));
    expect(normalizeText('AVDA San Martín 546')).toBe('avenida san martin 546');
    expect(normalizeText('Gral. Paz 10')).toBe('general paz 10');
    expect(normalizeText('Pje. Dr. Roca')).toBe('pasaje doctor roca');
  });

  it('la puntuación no cuenta', () => {
    expect(normalizeText('Papel Higienico Okey Max 6x80 mts.')).toBe(
      'papel higienico okey max 6x80 mts',
    );
    expect(normalizeText('Diarco, S.A.')).toBe('diarco s a');
  });
});
