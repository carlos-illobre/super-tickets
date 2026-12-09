// Cómo se muestra el comercio de cada compra (05 · R1.6, R1.7): la cadena impresa en su ticket, con
// el nombre que Carlos le puso si es la que le dio nombre al comercio; Carrefour, Disco y Diarco con
// su logo, reconocidos por el CUIT y la cadena; los demás, un círculo con su inicial, siempre del mismo
// color para la misma cadena.
import { describe, expect, it } from 'vitest';
import { chainOf } from './index.ts';
import { logoOf } from './rules.ts';

const diarco = { name: 'Diarco Barrio', readName: 'Diarco Barrio', taxId: '30607371799' };
const jumboRetail = { name: 'Disco', readName: 'Disco', taxId: '30708772964' };
const plain = (name: string) => ({ name, readName: name, taxId: null });

describe('la cadena de una compra', () => {
  it('stores-E15: un ticket de Carrefour, con el CUIT de INC S.A., lleva el logo de Carrefour; «Carrefour Market» también', () => {
    const carrefour = { name: 'Carrefour', readName: 'Carrefour', taxId: '30687310434' };
    expect(chainOf(carrefour, 'Carrefour')).toMatchObject({ name: 'Carrefour', logo: 'carrefour' });
    expect(chainOf(carrefour, 'CARREFOUR MARKET').logo).toBe('carrefour');
  });

  it('stores-E18: un ticket de Coto se muestra con un círculo con la «C», no con un logo', () => {
    expect(chainOf(plain('Coto'), 'Coto')).toMatchObject({
      name: 'Coto',
      logo: null,
      initial: 'C',
    });
  });

  it('stores-E16: el «Autoservicio Lin» tiene la «A» y en todas sus compras el mismo color', () => {
    const lin = plain('Autoservicio Lin');
    const first = chainOf(lin, 'Autoservicio Lin');
    expect(first).toMatchObject({ initial: 'A', logo: null });
    expect(chainOf(lin, 'AUTOSERVICIO LIN').color).toBe(first.color);
    expect(first.color).toBeGreaterThanOrEqual(0);
    expect(first.color).toBeLessThan(8);
  });

  it('stores-E17: Diarco renombrado «Mi mayorista» sigue con el logo de Diarco', () => {
    expect(chainOf(diarco, 'Diarco Barrio').logo).toBe('diarco');
    expect(chainOf({ ...diarco, name: 'Mi mayorista' }, 'Diarco Barrio')).toMatchObject({
      name: 'Mi mayorista',
      logo: 'diarco',
    });
  });

  it('stores-E19: una compra en Disco dice «Disco», con el logo de Disco', () => {
    expect(chainOf(jumboRetail, 'Disco')).toMatchObject({ name: 'Disco', logo: 'disco' });
  });

  it('stores-E20: una compra en Jumbo del comercio que se llama Disco dice «Jumbo», con la «J» y sin el logo de Disco', () => {
    expect(chainOf(jumboRetail, 'Jumbo')).toMatchObject({
      name: 'Jumbo',
      logo: null,
      initial: 'J',
    });
    expect(chainOf(jumboRetail, 'Vea').logo).toBeNull();
  });

  it('stores-E03: el comercio renombrado a «Diarco» se muestra así en las compras de su cadena, con el mismo color', () => {
    const renamed = chainOf({ ...diarco, name: 'Diarco' }, 'Diarco Barrio');
    expect(renamed).toMatchObject({ name: 'Diarco', initial: 'D' });
    expect(renamed.color).toBe(chainOf(diarco, 'Diarco Barrio').color);
  });

  it('sin la cadena leída, la del comercio; un nombre sin letras, «?»', () => {
    expect(chainOf(diarco, null)).toMatchObject({ name: 'Diarco Barrio', logo: 'diarco' });
    expect(chainOf(plain('¡¡'), null).initial).toBe('?');
  });
});

describe('el logo', () => {
  it('R1.6: hace falta la cadena y el CUIT de su empresa; una cadena que se llama igual con otro CUIT, o sin CUIT, no lo lleva', () => {
    expect(logoOf('30607371799', 'Diarco')).toBe('diarco');
    expect(logoOf('20123456786', 'Diarco')).toBeNull();
    expect(logoOf(null, 'Carrefour')).toBeNull();
    expect(logoOf('30607371799', 'Supermercado Diarco')).toBeNull();
    expect(logoOf('30687310434', '')).toBeNull();
  });
});
