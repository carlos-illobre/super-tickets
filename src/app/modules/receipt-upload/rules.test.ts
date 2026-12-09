// Cuándo se cargó un ticket en curso, como se lee en su tarjeta (03 · pantalla 2), en la hora de
// Argentina.
import { describe, expect, it } from 'vitest';
import { whenText } from './rules.ts';

const now = new Date('2026-12-08T23:30:00Z');

describe('cuándo se cargó', () => {
  it.each([
    ['2026-12-08T23:29:30Z', 'recién'],
    ['2026-12-08T23:20:00Z', 'hoy 20:20'],
    ['2026-12-08T02:30:00Z', 'ayer 23:30'],
    ['2026-12-07T02:59:00Z', '06/12 23:59'],
  ])('%s se lee «%s»', (at, text) => {
    expect(whenText(new Date(at), now)).toBe(text);
  });
});
