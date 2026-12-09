// Cómo se muestra el comercio de cada compra (05 · R1.6, R1.7): la cadena impresa en su ticket, con
// el nombre que Carlos le puso si es la que le dio nombre al comercio, y un círculo con su inicial,
// siempre del mismo color para la misma cadena. Los logos llegan con T062.
import { describe, expect, it } from 'vitest';
import { chainOf } from './index.ts';

const diarco = { name: 'Diarco Barrio', readName: 'Diarco Barrio' };

describe('la cadena de una compra', () => {
  it('stores-E18: un ticket de Coto se muestra con un círculo con la «C», no con un logo', () => {
    expect(chainOf({ name: 'Coto', readName: 'Coto' }, 'Coto')).toMatchObject({
      name: 'Coto',
      initial: 'C',
    });
  });

  it('stores-E16: el «Autoservicio Lin» tiene la «A» y en todas sus compras el mismo color', () => {
    const lin = { name: 'Autoservicio Lin', readName: 'Autoservicio Lin' };
    const first = chainOf(lin, 'Autoservicio Lin');
    expect(first.initial).toBe('A');
    expect(chainOf(lin, 'AUTOSERVICIO LIN').color).toBe(first.color);
    expect(first.color).toBeGreaterThanOrEqual(0);
    expect(first.color).toBeLessThan(8);
  });

  it('stores-E20: una compra en Jumbo del comercio que se llama Disco dice «Jumbo», con la «J»', () => {
    const disco = { name: 'Disco', readName: 'Disco' };
    expect(chainOf(disco, 'Jumbo')).toMatchObject({ name: 'Jumbo', initial: 'J' });
    expect(chainOf(disco, 'Disco').name).toBe('Disco');
  });

  it('stores-E03: el comercio renombrado a «Diarco» se muestra así en las compras de su cadena, con el mismo color', () => {
    const renamed = chainOf({ ...diarco, name: 'Diarco' }, 'Diarco Barrio');
    expect(renamed).toMatchObject({ name: 'Diarco', initial: 'D' });
    expect(renamed.color).toBe(chainOf(diarco, 'Diarco Barrio').color);
  });

  it('sin la cadena leída, la del comercio; un nombre sin letras, «?»', () => {
    expect(chainOf(diarco, null).name).toBe('Diarco Barrio');
    expect(chainOf({ name: '¡¡', readName: '¡¡' }, null).initial).toBe('?');
  });
});
