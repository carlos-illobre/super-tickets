// El tamaño de la foto achicada: el lado más largo pedido, sin agrandar una más chica.
import { describe, expect, it } from 'vitest';
import { targetSize } from './shrink.ts';

describe('el achique', () => {
  it('lleva el lado más largo al pedido y no agranda', () => {
    expect(targetSize({ width: 3472, height: 4624 }, 2576)).toEqual({ width: 1934, height: 2576 });
    expect(targetSize({ width: 4624, height: 3472 }, 2576)).toEqual({ width: 2576, height: 1934 });
    expect(targetSize({ width: 1000, height: 800 }, 2576)).toEqual({ width: 1000, height: 800 });
    expect(targetSize({ width: 10_000, height: 1 }, 2576)).toEqual({ width: 2576, height: 1 });
  });
});
