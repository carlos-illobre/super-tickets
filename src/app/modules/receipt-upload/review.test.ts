// Revisar un ticket (03 · pantalla 3; R4.2): se abre tocando su tarjeta en Inicio y muestra la cuenta
// completa, las etiquetas que llevan a cada dato y lo marcado.

import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { reviewTicket } from '../../testing/receipts.ts';
import { openReview, reviewPath as path, ready } from '../../testing/review.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { reviewKit } from '../../views/standard/receipt-upload/review-kit.ts';

describe('abrir la revisión', () => {
  it('receipt-upload-E46: arriba se ve la cuenta completa con la diferencia', async () => {
    await openReview();
    await ready();
    expect(reviewKit.title()).toBe('No cierra por $ 1.250,00');
    expect(reviewKit.clean()).toBe(false);
    expect(reviewKit.account()).toEqual([
      ['Productos', '$ 89.097,01'],
      ['Descuentos', '−$ 12.014,86'],
      ['Calculado', '$ 77.082,15'],
      ['Total leído', '$ 75.832,15'],
      ['Diferencia', '$ 1.250,00'],
    ]);
    expect(reviewKit.chips()).toEqual([]);
    expect(reviewKit.facts()).toEqual([
      ['Comercio', 'Diarco Barrio', null, null],
      ['Sucursal', '383 · Av. San Martín 546', null, null],
      ['Fecha', '06/12/2026', null, null],
      ['Hora', '18:54', null, null],
      ['Comprobante', '02809-00202637', null, null],
    ]);
    expect(reviewKit.lines()[0]).toEqual([
      'Cacao Nesquik 800 Gr',
      'Cacao Nesquik 800 Gr · 8445291121904',
      '1 un. × $ 13.158,75',
      '$ 13.158,75',
      '15% Billeteras Virtuales −$ 1.973,81',
      'Pagado $ 11.184,94',
    ]);
    expect(reviewKit.purchaseDiscounts()).toEqual([]);
    expect(reviewKit.totalTag()).toBeNull();
    expect(reviewKit.totals()).toEqual([
      'Importes$ 89.097,01',
      'Ahorro−$ 12.014,86',
      'Total $ 75.832,15',
    ]);
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Inicio');
  });

  it('un ticket que ya no está para revisar lo dice; si no hay conexión, se reintenta', async () => {
    await openReview([409, { error: 'not-to-review' }]);
    await waitFor(() => expect(reviewKit.message()).toBe('Este ticket ya no está para revisar'));
  });

  it('sin poder traerlo, «Reintentar» lo vuelve a pedir', async () => {
    const server = await openReview([500, { error: 'unexpected' }]);
    await waitFor(() =>
      expect(reviewKit.message()).toBe('No se pudo traer el ticket. Revisá la conexión.'),
    );
    server.set(`GET ${path}`, [200, reviewTicket()]);
    await reviewKit.press('Reintentar');
    await ready();
  });
});

describe('lo marcado', () => {
  it('la fecha y el total que corrigió el QR se señalan, con su nota en la hoja', async () => {
    await openReview([
      200,
      reviewTicket({
        totalCents: 7_708_215,
        flags: [
          { field: 'date', reason: 'per-qr' },
          { field: 'totalCents', reason: 'per-qr' },
          { field: 'store.taxId', reason: 'per-qr' },
        ],
      }),
    ]);
    await ready();
    expect(reviewKit.title()).toBe('Las cuentas cierran');
    expect(reviewKit.why()).toEqual(['La fecha la corrigió el QR.']);
    expect(reviewKit.chips()).toEqual(['1 dato dudoso', 'Fecha a verificar', 'Total a verificar']);
    expect(reviewKit.account()[3]).toEqual(['Total según el QR', '$ 77.082,15']);
    expect(reviewKit.facts()[0]).toEqual(['Comercio', 'Diarco Barrio', 'según el QR', 'marcado']);
    expect(reviewKit.facts()[2]).toEqual(['Fecha', '06/12/2026', 'según el QR', 'marcado']);
    expect(reviewKit.totalTag()).toBe('según el QR');
    await reviewKit.editFact('Fecha');
    expect(reviewKit.sheetNote()).toBe('La fecha la corrigió el QR.');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.chips()).toEqual(['1 dato dudoso', 'Total a verificar']);
    await reviewKit.editTotal();
    expect(reviewKit.sheetNote()).toBe('El total lo corrigió el QR.');
    await reviewKit.closeSheet();
    await reviewKit.editFact('Hora');
    expect(reviewKit.sheetNote()).toBeNull();
  });

  it('una fecha futura o de hace más de un año queda «a verificar» y dice por qué', async () => {
    await openReview([200, reviewTicket({ date: '2027-12-08' })]);
    await ready();
    expect(reviewKit.why()).toEqual(['La fecha es futura.']);
    expect(reviewKit.facts()[2]).toEqual(['Fecha', '08/12/2027', 'Fecha futura', 'marcado']);
    await reviewKit.editFact('Fecha');
    await reviewKit.type('Día, mes y año', '06/12/2024');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.why()).toEqual(['La fecha es de hace más de un año.']);
    expect(reviewKit.facts()[2]?.[2]).toBe('Hace más de un año');
    expect(reviewKit.chips()).toEqual(['Fecha a verificar']);
  });

  it('sin comercio, fecha ni total, cada uno tiene su etiqueta; lo sin leer, «Marcado»', async () => {
    await openReview([
      200,
      reviewTicket({
        store: { tradeName: null, taxId: null },
        date: null,
        time: null,
        receiptNumber: null,
        totalCents: null,
        unitCount: 10,
        flags: [
          { field: 'date', reason: 'unread' },
          { field: 'time', reason: 'unread' },
          { field: 'receiptNumber', reason: 'unread' },
          { field: 'totalCents', reason: 'unread' },
        ],
      }),
    ]);
    await ready();
    expect(reviewKit.title()).toBe('Falta el total');
    expect(reviewKit.account().at(-1)).toEqual(['Diferencia', '—']);
    expect(reviewKit.chips()).toEqual([
      '3 datos dudosos',
      'Falta el comercio',
      'Falta la fecha',
      'Falta el total',
    ]);
    expect(reviewKit.facts()).toEqual([
      ['Comercio', 'Sin leer', 'Marcado', 'marcado'],
      ['Sucursal', '383 · Av. San Martín 546', null, null],
      ['Fecha', 'Sin leer', 'Marcado', 'marcado'],
      ['Hora', 'Sin leer', 'Marcado', 'marcado'],
      ['Comprobante', 'Sin leer', 'Marcado', 'marcado'],
    ]);
    expect(reviewKit.totals().at(-1)).toBe('Total sin leer');
    expect(reviewKit.totalTag()).toBe('Marcado');
    await reviewKit.tapChip('3 datos dudosos');
    expect(reviewKit.highlighted()).toBe('f-time');
    await reviewKit.editFact('Fecha');
    expect(reviewKit.value('Día, mes y año')).toBe('');
    await reviewKit.closeSheet();
    await reviewKit.editFact('Hora');
    expect(reviewKit.value('Hora y minutos')).toBe('');
    await reviewKit.closeSheet();
    await reviewKit.editTotal();
    expect(reviewKit.value('Lo que dice el ticket')).toBe('');
  });

  it('sin CUIT y sin un comercio sin CUIT de ese nombre, se marca el comercio', async () => {
    await openReview([
      200,
      reviewTicket({
        store: { tradeName: 'ALMACEN DON JOSE', taxId: null },
        footerDiscounts: [
          { name: 'Puntos', amountCents: 100 },
          ...reviewTicket().draft.footerDiscounts,
        ],
        flags: [
          { field: 'store', reason: 'no-tax-id' },
          { field: 'footerDiscounts.1.amountCents', reason: 'unread' },
        ],
      }),
    ]);
    await ready();
    expect(reviewKit.chips()).toEqual(['1 dato dudoso', 'Comercio sin CUIT']);
    expect(reviewKit.facts()[0]).toEqual([
      'Comercio',
      'ALMACEN DON JOSE',
      'Sin CUIT: elegí el comercio',
      'marcado',
    ]);
    await reviewKit.tapChip('1 dato dudoso');
    expect(reviewKit.highlighted()).toBe('sec-discounts');
    // Quitar un descuento del pie corre las marcas de los que siguen.
    await reviewKit.editDiscount(0);
    await reviewKit.sheetPress('Quitar descuento');
    await reviewKit.tapChip('1 dato dudoso');
    expect(reviewKit.highlighted()).toBe('sec-discounts');
  });

  it('un comercio leído solo por su CUIT se ve con el CUIT', async () => {
    await openReview([
      200,
      reviewTicket({
        store: { tradeName: null, taxId: '30607371799' },
        flags: [
          { field: 'lines.2.amountCents', reason: 'unread' },
          { field: 'unitCount', reason: 'unit-count' },
        ],
      }),
    ]);
    await ready();
    expect(reviewKit.facts()[0]?.[1]).toBe('30-60737179-9');
    // Quitar un renglón corre las marcas de los que siguen.
    await reviewKit.editLine(0);
    await reviewKit.sheetPress('Quitar renglón');
    expect(reviewKit.flaggedLines()).toEqual(['Bife De Chorizo En Trozo x Kg']);
    // El renglón, la cantidad de unidades y el descuento del pie que ya no coincide.
    await reviewKit.tapChip('3 datos dudosos');
    expect(reviewKit.highlighted()).toBe('it-1');
  });
});
