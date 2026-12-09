// El juego de prueba (ADR-009): lo esperado de Diarco cumple su formato y sus cuentas cierran, y
// cada entrada, leída con su grabación, da lo esperado (02 · E02: la foto entera y las dos mitades
// dan lo mismo).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localImages } from '@carlos-illobre/images/local';
import { describe, expect, it } from 'vitest';
import { compareTickets } from './commands.ts';
import { listTickets, loadTicket } from './test-set.ts';

export const testSet = join(import.meta.dirname, '../../../../tests/receipts');
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

describe('el juego de prueba', () => {
  it('lo esperado de Diarco cierra: renglones menos descuentos es el total', () => {
    const { expected, inputs, qr } = loadTicket(testSet, 'diarco-barrio-2026-12-06');
    const lines = sum(expected.lines.map((line) => line.amountCents));
    const discounts = expected.lines.flatMap((line) => line.discounts.map((d) => d.amountCents));
    expect(lines - sum(discounts)).toBe(expected.totalCents);
    // El bloque «Descuentos» del pie resume los de los renglones.
    expect(sum(expected.footerDiscounts.map((d) => d.amountCents))).toBe(sum(discounts));
    // El subtotal impreso redondea: los renglones suman un centavo más.
    expect(lines - (expected.subtotalCents ?? 0)).toBe(1);
    expect(inputs.map((input) => input.name)).toEqual(['full', 'top+bottom']);
    // El QR está cortado en las tres fotos.
    expect(qr).toBeNull();
  });

  // Sin renglones de error: también lo de después de los controles (`after`: 5 ítems, cierra, sin
  // marcas; 02 · E08, E16).
  it('receipt-reader-E02: con las grabaciones, cada entrada de cada ticket da lo esperado', async () => {
    const report = await compareTickets({
      root: testSet,
      model: 'claude-haiku-5-5',
      // Lo grabado no necesita la clave.
      apiKey: undefined,
      images: localImages(),
      fetch: globalThis.fetch,
      live: false,
    });
    expect(report.filter((row) => row.includes(': '))).toEqual([
      expect.stringMatching(/^diarco-barrio-2026-12-06\/full: 36\/36 datos · 0 sin leer · /),
      expect.stringMatching(/^diarco-barrio-2026-12-06\/top\+bottom: 36\/36 datos · 0 sin leer/),
      'Datos acertados: 100 % (72/72), 0 sin leer',
      'Tickets sin error: 100 % (2/2)',
      expect.stringMatching(/^Tiempo máximo: \d+ ms · Costo total: US\$ 0,002$/),
    ]);
  }, 60_000);

  it('un expected.json que no cumple el formato no se lee', () => {
    const root = mkdtempSync(join(tmpdir(), 'juego-'));
    mkdirSync(join(root, 'malo'));
    writeFileSync(join(root, 'malo/expected.json'), JSON.stringify({ inputs: [] }));
    expect(() => listTickets(root)).toThrow('malo/expected.json no cumple el formato');
  });

  it('hasta 500 tickets', () => {
    const root = mkdtempSync(join(tmpdir(), 'juego-'));
    for (let index = 0; index <= 500; index++) {
      mkdirSync(join(root, `t${index}`));
      writeFileSync(join(root, `t${index}/expected.json`), '{}');
    }
    // Una carpeta sin expected.json no cuenta.
    mkdirSync(join(root, 'sin-esperado'));
    expect(() => listTickets(root)).toThrow('más de 500 tickets');
  });
});
