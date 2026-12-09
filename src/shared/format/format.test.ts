// Cómo se escriben los números y las fechas (00 · R4).
import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDiscount,
  formatDollars,
  formatListDate,
  formatMoney,
  formatMonth,
  formatMonthName,
  formatMonthTitle,
  formatPercent,
  formatPesos,
  formatQuantity,
  formatReadingCost,
  formatTime,
  formatWholePercent,
} from './index.ts';

describe('los importes (00 · R4.1)', () => {
  it('app-E12: el total del ticket de Diarco dice «$ 77.082,15»', () => {
    expect(formatMoney(7_708_215)).toBe('$ 77.082,15');
  });

  it('con punto de miles, coma decimal y siempre dos decimales', () => {
    expect(formatMoney(0)).toBe('$ 0,00');
    expect(formatMoney(5)).toBe('$ 0,05');
    expect(formatMoney(100_000_000)).toBe('$ 1.000.000,00');
    expect(formatMoney(-197_381)).toBe('−$ 1.973,81');
  });

  it('settings-E04: un monto en pesos enteros, como la tolerancia, sin decimales', () => {
    expect(formatPesos(10_000)).toBe('$ 100');
    expect(formatPesos(10_000_000)).toBe('$ 100.000');
  });

  it('un descuento se escribe en negativo', () => {
    expect(formatDiscount(197_381)).toBe('−$ 1.973,81');
    expect(formatDiscount(-197_381)).toBe('−$ 1.973,81');
  });
});

describe('las fechas y las horas (00 · R4.2)', () => {
  it('día, mes y año', () => {
    expect(formatDate('2026-12-06')).toBe('06/12/2026');
  });

  it('app-E14: en las listas, sin el año si es el año en curso', () => {
    expect(formatListDate('2026-12-06', '2026-12-08')).toBe('06/12');
    expect(formatListDate('2026-12-06', '2027-01-02')).toBe('06/12/2026');
  });

  it('la hora de 0 a 23 y los meses con su nombre', () => {
    expect(formatTime('18:54')).toBe('18:54');
    expect(formatTime('18:54:54')).toBe('18:54');
    expect(formatMonth('2026-12')).toBe('diciembre 2026');
    expect(formatMonth('2027-01')).toBe('enero 2027');
    expect(formatMonthName('2027-01')).toBe('enero');
    expect(formatWholePercent(54.6)).toBe('55 %');
    expect(formatMonthTitle('2026-12')).toBe('Diciembre 2026');
    expect(formatMonthTitle('2026-12', { year: false })).toBe('Diciembre');
  });
});

describe('las cantidades (00 · R4.3)', () => {
  it('app-E13: el bife de chorizo dice «2,060 kg»; la leche, «3 un.»', () => {
    expect(formatQuantity(2_060, 'kg')).toBe('2,060 kg');
    expect(formatQuantity(3_000, 'unit')).toBe('3 un.');
    expect(formatQuantity(1_095, 'kg')).toBe('1,095 kg');
    expect(formatQuantity(12_000, 'unit')).toBe('12 un.');
  });
});

describe('los porcentajes (00 · R4.4)', () => {
  it('con un decimal y su signo', () => {
    expect(formatPercent(8.2)).toBe('+8,2 %');
    expect(formatPercent(-3)).toBe('−3,0 %');
    expect(formatPercent(0)).toBe('0,0 %');
    expect(formatPercent(0.04)).toBe('0,0 %');
    expect(formatPercent(12.35)).toBe('+12,4 %');
  });
});

describe('lo que cuesta leer tickets (00 · R4.5)', () => {
  it('cada lectura con tres decimales y los totales con dos, en dólares', () => {
    expect(formatReadingCost(12_345)).toBe('US$ 0,012');
    expect(formatReadingCost(2_000)).toBe('US$ 0,002');
    expect(formatDollars(350_000)).toBe('US$ 0,35');
    expect(formatDollars(12_345_678)).toBe('US$ 12,35');
  });
});
