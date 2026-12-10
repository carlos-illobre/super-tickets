// Lo que se queda sin compras deja de existir (04 · R4.6; 05 · R1.5, R2.6; 06 · R1.7; E19, E20, E09):
// al corregir o reemplazar una compra, el producto, el comercio o la sucursal que ninguna otra compra
// usa ya no se reutiliza ni se elige; «Deshacer» lo recupera hasta que la tarea del minuto lo borra.
import type { PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import { describe, expect, it } from 'vitest';
import { diarcoRead, editing, savedPurchase as saved } from '../../testing/purchases.ts';

type Item = PurchaseDetail['items'][number];
type Tools = Awaited<ReturnType<typeof saved>>;

const another = (receiptNumber: string, read = diarcoRead()) => ({ ...read, receiptNumber });

async function saveOther(tools: Tools, read = another('02809-00202999')) {
  const { purchaseId } = (await tools.save(read)) as { purchaseId: string };
  return editing(tools, purchaseId);
}

const choices = async (tools: Tools) =>
  (
    (await (await tools.get('/api/stores/choices')).json()) as { stores: { name: string }[] }
  ).stores.map((store) => store.name);

describe('lo que se queda sin compras', () => {
  it('purchases-E19: quitar el único ítem de un producto lo deja sin compras; con «Deshacer», vuelve', async () => {
    const tools = await saved();
    const cacao = (await tools.detail()).items[0] as Item;
    const removed = await tools.correct({ kind: 'removeItem', index: 0 });
    const back = await tools.correct(removed.undo);
    expect(back.purchase?.items[0]?.productId).toBe(cacao.productId);
    // Recuperado, otro ticket con el cacao lo reconoce.
    expect((await (await saveOther(tools)).detail()).items[0]?.productId).toBe(cacao.productId);
  });

  it('purchases-E19: sin «Deshacer», el producto no se reutiliza: otro ticket con el cacao crea uno nuevo', async () => {
    const tools = await saved();
    const cacao = (await tools.detail()).items[0] as Item;
    const removed = await tools.correct({ kind: 'removeItem', index: 0 });
    const other = await saveOther(tools);
    expect((await other.detail()).items[0]?.productId).not.toBe(cacao.productId);
    // El de antes ya no está: «Deshacer» llega tarde.
    expect(await tools.correct(removed.undo)).toEqual({ status: 409, error: 'stale' });
  });

  it('pasado el minuto la tarea lo borra y «Deshacer» llega tarde; antes del minuto, no', async () => {
    const tools = await saved();
    const removed = await tools.correct({ kind: 'removeItem', index: 0 });
    tools.server.clock.advance(59_000);
    await tools.server.jobs.run();
    const back = await tools.correct(removed.undo);
    expect(back.status).toBe(200);
    const again = await tools.correct({ kind: 'removeItem', index: 0 });
    tools.server.clock.advance(61_000);
    await tools.server.jobs.run();
    expect(await tools.correct(again.undo)).toEqual({ status: 409, error: 'stale' });
  });

  it('una sucursal sin compras también se borra pasado el minuto: volver a ella llega tarde', async () => {
    const tools = await saved();
    const moved = await tools.correct({ kind: 'branch', number: '120', address: null });
    tools.server.clock.advance(61_000);
    await tools.server.jobs.run();
    expect(await tools.correct(moved.undo)).toEqual({ status: 409, error: 'stale' });
  });

  it('products-E20: corregir el código mal leído deja sin compras al producto que nació del error', async () => {
    const tools = await saved();
    const read = diarcoRead();
    const misread = another('02809-00202999', {
      ...read,
      lines: read.lines.map((line) =>
        line.code === '7790895000997' ? { ...line, code: '7790895000991' } : line,
      ),
    });
    const other = await saveOther(tools, misread);
    const wrong = (await other.detail()).items[2] as Item;
    await other.correct({ kind: 'item', index: 2, line: { ...wrong, code: '7790895000997' } });
    const third = await saveOther(tools, { ...misread, receiptNumber: '02809-00203000' });
    expect((await third.detail()).items[2]?.productId).not.toBe(wrong.productId);
  });

  it('stores-E09: corregir el comercio de la única compra de un CUIT mal leído lo saca de la lista; «Deshacer» lo vuelve', async () => {
    const tools = await saved();
    const read = diarcoRead();
    const misread = await saveOther(tools, {
      ...another('02809-00202999', read),
      store: { tradeName: 'Diarco Barrio Mal', taxId: '30-99999999-9' },
    });
    expect(await choices(tools)).toContain('Diarco Barrio Mal');
    const { storeId } = await tools.detail();
    const moved = await misread.correct({ kind: 'store', storeId });
    expect(await choices(tools)).not.toContain('Diarco Barrio Mal');
    await misread.correct(moved.undo);
    expect(await choices(tools)).toContain('Diarco Barrio Mal');
  });

  it('reemplazar una compra repetida deja sin compras lo que solo tenía la anterior (03 · R5.4)', async () => {
    const tools = await saved();
    const read = diarcoRead();
    const first = await saveOther(tools, {
      ...another('02809-00202999', read),
      store: { tradeName: 'Diarco Mal', taxId: '30-99999999-9' },
    });
    const { purchaseId } = (await tools.purchases.save({
      read: another('02809-00202999', read),
      readingId: null,
      copies: [],
      storeId: null,
      replaces: (await first.detail()).id,
    })) as { purchaseId: string };
    expect(purchaseId).toBeDefined();
    expect(await choices(tools)).not.toContain('Diarco Mal');
  });

  it('si la repetida ya no está, se guarda igual y no reemplaza nada', async () => {
    const tools = await saved();
    const result = await tools.purchases.save({
      read: another('02809-00202999'),
      readingId: null,
      copies: [],
      storeId: null,
      replaces: '00000000-0000-7000-8000-000000000000',
    });
    expect(result.saved).toBe(true);
  });
});
