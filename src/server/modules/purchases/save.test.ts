// Guardar una compra (04 · R1; diseño de purchases): con su comercio, su sucursal, cada ítem con su
// producto, los descuentos, las copias chicas y el candado de guardar, que no deja guardar dos veces el
// mismo ticket (03 · R5.1).
import { type PurchaseDetail, purchaseDetail } from '@super-tickets/shared/contracts/purchases';
import type { ReadLine } from '@super-tickets/shared/contracts/receipt-reader';
import { describe, expect, it } from 'vitest';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

// Lo que sale cumple el contrato que valida la aplicación.
const detailOf = async (
  get: (path: string) => Promise<Response>,
  id: string,
): Promise<PurchaseDetail> =>
  purchaseDetail.parse(await (await get(`/api/purchases/${id}`)).json());

describe('guardar una compra', () => {
  it('purchases-E02: el ticket de Diarco queda con 5 ítems, el bife en uno de 2,060 kg, ahorro $ 12.014,86 y total $ 77.082,15', async () => {
    const { save, get } = await purchasesServer();
    const result = await save(diarcoRead());
    expect(result).toMatchObject({
      saved: true,
      summary: {
        storeName: 'Diarco Barrio',
        date: '2026-12-06',
        totalCents: 7_708_215,
        productCount: 5,
        notBalancedByCents: null,
      },
    });
    const detail = await detailOf(get, (result as { purchaseId: string }).purchaseId);
    expect(detail).toMatchObject({
      store: { name: 'Diarco Barrio', initial: 'D' },
      branch: '383 · Av. San Martín 546',
      date: '2026-12-06',
      time: '18:54',
      receiptNumber: '02809-00202637',
      savingsCents: 1_201_486,
      totalCents: 7_708_215,
      notBalancedByCents: null,
      copyCount: 0,
      version: 1,
    });
    expect(detail.items).toHaveLength(5);
    const beef = detail.items.find((item) => item.code === '17637');
    expect(beef).toMatchObject({ quantityMilli: 2060, unit: 'kg', flagged: false });
  });

  it('purchases-E03: el cacao de $ 13.158,75 con $ 1.973,81 de descuento se pagó $ 11.184,94', async () => {
    const { save, get } = await purchasesServer();
    const { purchaseId } = (await save(diarcoRead())) as { purchaseId: string };
    const cacao = (await detailOf(get, purchaseId)).items[0];
    expect(cacao).toMatchObject({
      productName: 'Cacao en polvo Nesquik 800 g',
      description: 'Cacao Nesquik 800 Gr',
      amountCents: 1_315_875,
      discounts: [{ name: '15% Billeteras Virtuales', amountCents: 197_381 }],
      paidCents: 1_118_494,
    });
  });

  it('purchases-E04: dos ítems de $ 6.000 y $ 4.000 con un cupón de $ 1.000 sobre la compra se pagaron $ 5.400 y $ 3.600', async () => {
    const { save, get } = await purchasesServer();
    const line = { ...(diarcoRead().lines[0] as ReadLine), discounts: [], quantityMilli: 1000 };
    const read = {
      ...diarcoRead(),
      lines: [
        { ...line, code: '1', unitPriceCents: 600_000, amountCents: 600_000 },
        { ...line, code: '2', unitPriceCents: 400_000, amountCents: 400_000 },
      ],
      footerDiscounts: [{ name: 'Cupón', amountCents: 100_000 }],
      branch: { number: null, address: null },
      totalCents: 900_000,
      unitCount: 2,
    };
    const { purchaseId } = (await save(read)) as { purchaseId: string };
    const detail = await detailOf(get, purchaseId);
    expect(detail.items.map((item) => item.paidCents)).toEqual([540_000, 360_000]);
    expect(detail.purchaseDiscounts).toEqual([{ name: 'Cupón', amountCents: 100_000 }]);
    expect(detail.savingsCents).toBe(100_000);
    expect(detail.branch).toBeNull();
  });

  it('una compra que no cierra lleva «no cierra por» con la tolerancia vigente, y su renglón que no da, marcado', async () => {
    const { save, get } = await purchasesServer();
    const read = diarcoRead();
    const lines = read.lines.map((line, index) =>
      index === 0 ? { ...line, amountCents: (line.amountCents as number) + 50_000 } : line,
    );
    const { purchaseId, summary } = (await save({ ...read, lines })) as {
      purchaseId: string;
      summary: { notBalancedByCents: number | null };
    };
    expect(summary.notBalancedByCents).toBe(50_000);
    const detail = await detailOf(get, purchaseId);
    expect(detail.notBalancedByCents).toBe(50_000);
    expect(detail.items[0]?.flagged).toBe(true);
  });

  it('el mismo ticket dos veces a la vez queda guardado una sola vez; el segundo es repetido (03 · R5.1)', async () => {
    const { save, purchases } = await purchasesServer();
    const [first, second] = await Promise.all([save(diarcoRead()), save(diarcoRead())]);
    const saved = [first, second].filter((result) => result.saved);
    expect(saved).toHaveLength(1);
    const repeated = [first, second].find((result) => !result.saved);
    expect(repeated).toEqual({
      saved: false,
      duplicateOf: (saved[0] as { purchaseId: string }).purchaseId,
    });
    expect(await purchases.hasAny()).toBe(true);
  });

  it('sin número de comprobante, el repetido es el de la misma fecha, hora y total', async () => {
    const { save } = await purchasesServer();
    const read = { ...diarcoRead(), receiptNumber: null };
    expect((await save(read)).saved).toBe(true);
    expect((await save(read)).saved).toBe(false);
    expect((await save({ ...read, time: '19:00' })).saved).toBe(true);
  });
});

describe('las copias chicas (03 · R6.2)', () => {
  it('se sirven solo con sesión, como imagen WebP que nunca cambia', async () => {
    const { save, get, server } = await purchasesServer();
    const copy = new Uint8Array([82, 73, 70, 70, 1, 2, 3]);
    const webp = { kind: 'webp', bytes: copy } as const;
    const { purchaseId } = (await save(diarcoRead(), [webp, webp])) as { purchaseId: string };
    expect((await detailOf(get, purchaseId)).copyCount).toBe(2);
    const response = await get(`/api/purchases/${purchaseId}/copies/2`);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/webp');
    expect(response.headers.get('Cache-Control')).toBe('private, max-age=31536000, immutable');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(copy);
    expect((await get(`/api/purchases/${purchaseId}/copies/3`)).status).toBe(404);
    expect((await server.request(`/api/purchases/${purchaseId}/copies/1`)).status).toBe(401);
  });

  it('receipt-upload-E13: la de un ticket que vino en el texto de un mail es ese texto', async () => {
    const { save, get } = await purchasesServer();
    const text = 'DIARCO BARRIO\nTOTAL 77.082,15 ñ';
    const { purchaseId } = (await save(diarcoRead(), [{ kind: 'text', text }])) as {
      purchaseId: string;
    };
    const response = await get(`/api/purchases/${purchaseId}/copies/1`);
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(await response.text()).toBe(text);
  });

  it('una compra que no existe, o un id que no es de una compra, es 404', async () => {
    const { get } = await purchasesServer();
    expect((await get('/api/purchases/018f0000-0000-7000-8000-000000000001')).status).toBe(404);
    expect((await get('/api/purchases/nada')).status).toBe(404);
    expect((await get('/api/purchases/nada/copies/1')).status).toBe(404);
    expect((await get('/api/purchases/018f0000-0000-7000-8000-000000000001/copies/0')).status).toBe(
      404,
    );
  });

  it('una compra que no se puede escribir no deja nada a medias', async () => {
    const { save, purchases } = await purchasesServer();
    await expect(save({ ...diarcoRead(), totalCents: null })).rejects.toThrow();
    expect(await purchases.hasAny()).toBe(false);
  });

  it('una compra sin renglones, como una devolución de todo, se guarda sin ítems', async () => {
    const { save, get } = await purchasesServer();
    const empty = {
      ...diarcoRead(),
      lines: [],
      footerDiscounts: [],
      totalCents: 0,
      unitCount: null,
    };
    const { purchaseId } = (await save(empty)) as { purchaseId: string };
    expect((await detailOf(get, purchaseId)).items).toEqual([]);
  });

  it('sin compras, hasAny es falso', async () => {
    const { purchases } = await purchasesServer();
    expect(await purchases.hasAny()).toBe(false);
  });
});
