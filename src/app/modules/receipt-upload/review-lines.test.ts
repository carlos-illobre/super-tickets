// Los renglones y los descuentos en la revisión (03 · R4.3): agregar, corregir y quitar, con sus
// descuentos, en una sola hoja.

import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { reviewTicket } from '../../testing/receipts.ts';
import { lastDraft, openReview, ready } from '../../testing/review.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { reviewKit } from '../../views/standard/receipt-upload/review-kit.ts';

describe('los renglones y los descuentos', () => {
  it('se agrega un renglón por peso con sus descuentos, y se quita otro', async () => {
    const server = await openReview();
    await ready();
    await reviewKit.press('Agregar renglón');
    expect(reviewKit.sheetTitle()).toBe('Agregar renglón');
    await reviewKit.type('Descripción del ticket', 'Queso Cremoso');
    await reviewKit.type('Código', '20123');
    await reviewKit.type('Cantidad o peso (un.)', 'medio');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí la cantidad así: 2 o 1,095');
    await reviewKit.type('Cantidad o peso (un.)', '0,500');
    await reviewKit.type('Precio unitario', '1000');
    await reviewKit.type('Importe', '500');
    await reviewKit.sheetPress('Agregar descuento');
    await reviewKit.sheetPress('Agregar descuento');
    await reviewKit.typeDiscount(0, 'Promo', '50');
    await reviewKit.typeDiscount(1, '', '');
    await reviewKit.sheetPress('Agregar descuento');
    await reviewKit.removeDiscountInSheet(2);
    expect(reviewKit.discountsInSheet()).toBe(2);
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.lines()[6]).toEqual([
      'Queso Cremoso',
      'Queso Cremoso · 20123',
      '0,500 kg × $ 1.000,00',
      '$ 500,00',
      'Promo −$ 50,00',
      'Pagado $ 450,00',
    ]);
    await waitFor(() => expect(frameKit.notice()).toBe('Agregado'));
    expect(lastDraft(server)?.draft.lines[6]).toMatchObject({
      unit: 'kg',
      codeKind: 'internal',
      discounts: [{ name: 'Promo', amountCents: 5000 }],
    });
    await reviewKit.editLine(1);
    expect(reviewKit.value('Cantidad o peso (kg)')).toBe('1,095');
    await reviewKit.closeSheet();
    await reviewKit.editLine(3);
    expect(reviewKit.value('Cantidad o peso (un.)')).toBe('2');
    await reviewKit.sheetPress('Quitar renglón');
    expect(reviewKit.lines()).toHaveLength(6);
    await waitFor(() => expect(frameKit.notice()).toBe('Quitado'));
  });

  it('un renglón sin nada leído se ve como nuevo; sin renglones, lo dice', async () => {
    const empty = {
      description: null,
      code: null,
      codeKind: null,
      quantityMilli: null,
      unit: 'unit' as const,
      unitPriceCents: null,
      amountCents: null,
      discounts: [{ name: null, amountCents: null }],
      cleanName: null,
    };
    await openReview([200, reviewTicket({ lines: [empty], footerDiscounts: [] })]);
    await ready();
    expect(reviewKit.lines()).toEqual([
      [
        'Renglón nuevo',
        'sin código',
        'sin leer × sin leer',
        'sin leer',
        'Descuento sin leer',
        'Pagado $ 0,00',
      ],
    ]);
    await reviewKit.editLine(0);
    expect(reviewKit.value('Importe')).toBe('');
    await reviewKit.sheetPress('Listo');
    await reviewKit.editLine(0);
    await reviewKit.sheetPress('Quitar renglón');
    expect(reviewKit.noLines()).toBe('No se leyó ningún renglón. Agregalos mirando la foto.');
  });

  it('los descuentos sobre la compra entera se agregan, se corrigen y se quitan', async () => {
    await openReview();
    await ready();
    await reviewKit.press('Agregar');
    expect(reviewKit.sheetTitle()).toBe('Descuento sobre la compra entera');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí el importe del descuento');
    await reviewKit.type('Importe', '-1.250,00');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.purchaseDiscounts()).toEqual(['Descuento−$ 1.250,00']);
    expect(reviewKit.title()).toBe('Cierra');
    await reviewKit.editDiscount(0);
    await reviewKit.type('Nombre', 'Cupón');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.purchaseDiscounts()).toEqual(['Cupón−$ 1.250,00']);
    await waitFor(() => expect(frameKit.notice()).toBe('Descuento corregido'));
    await reviewKit.editDiscount(0);
    await reviewKit.sheetPress('Quitar descuento');
    expect(reviewKit.purchaseDiscounts()).toEqual([]);
    await waitFor(() => expect(frameKit.notice()).toBe('Descuento quitado'));
  });
});
