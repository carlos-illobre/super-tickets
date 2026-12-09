// Borrar una compra (04 · R5; E13, E15; 05 · E10; 06 · E19): se borra con sus copias, el gasto del mes
// baja y lo que solo ella usaba deja de existir; con la versión vieja, 409.
import { describe, expect, it } from 'vitest';
import { diarcoRead, savedPurchase as saved } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof saved>>;

const remove = (tools: Tools, version: number, id = tools.purchaseId) =>
  tools.send('DELETE', `/api/purchases/${id}`, { version });

const choices = async (tools: Tools) =>
  ((await (await tools.get('/api/stores/choices')).json()) as { stores: { id: string }[] }).stores;

describe('borrar una compra', () => {
  it('purchases-E13: se borra con sus copias y el gasto del mes baja en su total', async () => {
    const tools = await saved();
    const before = await tools.monthTotal('2026-12');
    const { totalCents, version } = await tools.detail();
    const { purchaseId } = (await tools.save({ ...diarcoRead(), receiptNumber: '1-2' }, [
      { kind: 'webp', bytes: new Uint8Array([1, 2, 3]) },
    ])) as { purchaseId: string };
    expect((await tools.get(`/api/purchases/${purchaseId}/copies/1`)).status).toBe(200);
    const response = await remove(tools, 1, purchaseId);
    expect(response.status).toBe(204);
    expect((await tools.get(`/api/purchases/${purchaseId}`)).status).toBe(404);
    expect((await tools.get(`/api/purchases/${purchaseId}/copies/1`)).status).toBe(404);
    expect((await remove(tools, version)).status).toBe(204);
    expect(await tools.monthTotal('2026-12')).toBe(before - totalCents);
  });

  it('purchases-E15, products-E19: el producto comprado una sola vez deja de existir; otro ticket lo crea de nuevo', async () => {
    const tools = await saved();
    const { items, version } = await tools.detail();
    await remove(tools, version);
    const again = (await tools.save(diarcoRead())) as {
      purchaseId: string;
    };
    const detail = await (await tools.get(`/api/purchases/${again.purchaseId}`)).json();
    expect(detail.items[0].productId).not.toBe(items[0]?.productId);
  });

  it('stores-E10: el comercio y su sucursal de la única compra dejan de aparecer; otro ticket los crea de nuevo', async () => {
    const tools = await saved();
    const { storeId, version } = await tools.detail();
    expect((await choices(tools)).map((store) => store.id)).toContain(storeId);
    await remove(tools, version);
    expect(await choices(tools)).toEqual([]);
    const again = (await tools.save(diarcoRead())) as {
      purchaseId: string;
    };
    const detail = await (await tools.get(`/api/purchases/${again.purchaseId}`)).json();
    expect(detail.storeId).not.toBe(storeId);
    expect(detail.store.name).toBe('Diarco Barrio');
    expect(detail.branch).toBe('383 · Av. San Martín 546');
  });

  it('con la versión vieja, 409; la que no está, 404', async () => {
    const tools = await saved();
    const { version } = await tools.detail();
    await tools.correct({ kind: 'time', value: null });
    expect(await (await remove(tools, version)).json()).toEqual({ error: 'stale' });
    expect((await remove(tools, version + 1)).status).toBe(204);
    expect((await remove(tools, version + 1)).status).toBe(404);
    expect((await remove(tools, 1, 'no-es-un-id')).status).toBe(404);
  });
});
