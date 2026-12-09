// Corregir los datos de una compra (04 · R4.1, R4.2, R4.4, R4.7; E09, E11, E17, E20): cada cambio
// devuelve la compra como quedó, con las marcas calculadas de nuevo, y el cambio inverso para
// «Deshacer»; con la versión vieja, 409; lo obligatorio vacío, 422 y queda como estaba.
import {
  type ChangeResult,
  changeResult,
  purchaseDetail,
} from '@supermercado/shared/contracts/purchases';
import { describe, expect, it } from 'vitest';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

async function saved(read = diarcoRead()) {
  const tools = await purchasesServer();
  const { purchaseId } = (await tools.save(read)) as { purchaseId: string };
  const path = `/api/purchases/${purchaseId}`;
  const detail = async () => purchaseDetail.parse(await (await tools.get(path)).json());
  const correct = async (
    change: unknown,
    version?: number,
  ): Promise<Partial<ChangeResult> & { status: number; error?: string }> => {
    const response = await tools.send('PATCH', path, {
      version: version ?? (await detail()).version,
      change,
    });
    return response.ok
      ? { status: response.status, ...changeResult.parse(await response.json()) }
      : { status: response.status, error: (await response.json()).error };
  };
  const monthTotal = async (month: string) =>
    (await (await tools.get(`/api/purchases?month=${month}`)).json()).totalCents;
  return { ...tools, purchaseId, path, detail, correct, monthTotal };
}

describe('corregir los datos de una compra', () => {
  it('purchases-E09: corregir el total que estaba mal saca la marca «no cierra»; «Deshacer» la vuelve a poner', async () => {
    const { correct, detail } = await saved({ ...diarcoRead(), totalCents: 7_738_215 });
    expect((await detail()).notBalancedByCents).toBe(30_000);
    const fixed = await correct({ kind: 'total', value: 7_708_215 });
    expect(fixed.purchase?.notBalancedByCents).toBeNull();
    expect(fixed.purchase?.totalCents).toBe(7_708_215);
    expect(fixed.undo).toEqual({ kind: 'total', value: 7_738_215 });
    const undone = await correct(fixed.undo);
    expect(undone.purchase?.notBalancedByCents).toBe(30_000);
  });

  it('purchases-E11: corregir la fecha del 08/12 al 06/11 pasa la compra a noviembre y cambia el gasto de los dos meses', async () => {
    const { correct, monthTotal } = await saved({ ...diarcoRead(), date: '2026-12-08' });
    expect(await monthTotal('2026-12')).toBe(7_708_215);
    const fixed = await correct({ kind: 'date', value: '2026-11-06' });
    expect(fixed.purchase?.date).toBe('2026-11-06');
    expect(fixed.undo).toEqual({ kind: 'date', value: '2026-12-08' });
    expect(await monthTotal('2026-12')).toBe(0);
    expect(await monthTotal('2026-11')).toBe(7_708_215);
  });

  it('purchases-E17: sin fecha o sin total no se guarda y la compra sigue como estaba', async () => {
    const { correct, detail } = await saved();
    const before = await detail();
    expect(await correct({ kind: 'date', value: null })).toEqual({
      status: 422,
      error: 'required',
    });
    expect(await correct({ kind: 'total', value: null })).toEqual({
      status: 422,
      error: 'required',
    });
    expect(await detail()).toEqual(before);
  });

  it('purchases-E20: el bife juntado de dos renglones no queda marcado al corregir otro dato', async () => {
    const { correct } = await saved();
    const fixed = await correct({ kind: 'receiptNumber', value: '02809-00202638' });
    expect(fixed.purchase?.receiptNumber).toBe('02809-00202638');
    expect(fixed.purchase?.items.find((item) => item.code === '17637')?.flagged).toBe(false);
    expect(fixed.undo).toEqual({ kind: 'receiptNumber', value: '02809-00202637' });
  });

  it('la hora: se corrige y se borra; «Deshacer» la vuelve', async () => {
    const { correct } = await saved();
    const cleared = await correct({ kind: 'time', value: null });
    expect(cleared.purchase?.time).toBeNull();
    expect((await correct(cleared.undo)).purchase?.time).toBe('18:54');
  });

  it('la sucursal: pasa a otra del comercio o a una nueva; vacía, «sin sucursal»; «Deshacer» vuelve a la de antes', async () => {
    const { correct } = await saved();
    const other = await correct({ kind: 'branch', number: '120', address: 'Av. Rivadavia 100' });
    expect(other.purchase?.branch).toBe('120 · Av. Rivadavia 100');
    expect(other.undo?.kind).toBe('restoreBranch');
    const none = await correct({ kind: 'branch', number: null, address: null });
    expect(none.purchase?.branch).toBeNull();
    // El número reconoce la sucursal: la 383 es la de antes.
    const back = await correct({ kind: 'branch', number: '383', address: null });
    expect(back.purchase?.branch).toBe('383 · Av. San Martín 546');
    expect((await correct(none.undo)).purchase?.branch).toBe('120 · Av. Rivadavia 100');
  });

  it('con la versión vieja, 409 y nada cambia; una que no existe, 404; mal escrito, 400; sin sesión, 401', async () => {
    const { correct, detail, server, path, send } = await saved();
    const { version } = await detail();
    await correct({ kind: 'time', value: '19:00' });
    expect(await correct({ kind: 'time', value: '20:00' }, version)).toEqual({
      status: 409,
      error: 'stale',
    });
    expect((await detail()).time).toBe('19:00');
    const missing = '/api/purchases/00000000-0000-4000-8000-000000000000';
    const change = { version: 1, change: { kind: 'time', value: null } };
    expect((await send('PATCH', missing, change)).status).toBe(404);
    expect((await send('PATCH', '/api/purchases/x', change)).status).toBe(404);
    const wrong = { version: 1, change: { kind: 'date', value: '2026-02-31' } };
    expect((await send('PATCH', path, wrong)).status).toBe(400);
    const late = { version: 1, change: { kind: 'time', value: '24:00' } };
    expect((await send('PATCH', path, late)).status).toBe(400);
    expect(
      (await server.request(path, { method: 'PATCH', body: JSON.stringify(change) })).status,
    ).toBe(401);
  });
});
