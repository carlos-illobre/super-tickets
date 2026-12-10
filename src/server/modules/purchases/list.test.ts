// La lista de las compras por mes (04 · R2; 04 · pantalla 1): la más nueva arriba, con su cadena,
// su sucursal, la fecha, el total y la marca «no cierra»; arriba, cuántas son y el gasto del mes.
import { purchasesMonth } from '@super-tickets/shared/contracts/purchases';
import { describe, expect, it } from 'vitest';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

const monthOf = async (get: (path: string) => Promise<Response>, query = '') =>
  purchasesMonth.parse(await (await get(`/api/purchases${query}`)).json());

describe('las compras de un mes', () => {
  it('purchases-E01: el ticket de Diarco aparece en diciembre de 2026, sin marca', async () => {
    const { save, get } = await purchasesServer();
    const { purchaseId } = (await save(diarcoRead())) as { purchaseId: string };
    expect(await monthOf(get)).toEqual({
      today: '2026-12-08',
      month: '2026-12',
      isCurrent: true,
      firstMonth: '2026-12',
      count: 1,
      totalCents: 7_708_215,
      purchases: [
        {
          id: purchaseId,
          store: { name: 'Diarco Barrio', logo: 'diarco', initial: 'D', color: expect.any(Number) },
          branch: '383 · Av. San Martín 546',
          date: '2026-12-06',
          time: '18:54',
          totalCents: 7_708_215,
          notBalancedByCents: null,
        },
      ],
    });
  });

  it('purchases-E05, purchases-E06: sin mes, el en curso, la más nueva arriba; noviembre se pide aparte y no es el en curso', async () => {
    const { save, get, server } = await purchasesServer();
    const read = diarcoRead();
    await save({ ...read, receiptNumber: '1', date: '2026-11-20' });
    await save({ ...read, receiptNumber: '2', date: '2026-12-01', time: '10:00' });
    await save({ ...read, receiptNumber: '3', date: '2026-12-07', time: null });
    await save({ ...read, receiptNumber: '4', date: '2026-12-07', time: '09:00' });
    const before = server.queries();
    const december = await monthOf(get);
    // Una cantidad fija de consultas: la sesión, las compras, la primera, los comercios y las sucursales.
    expect(server.queries() - before).toBeLessThanOrEqual(6);
    expect(december.purchases.map((purchase) => [purchase.date, purchase.time])).toEqual([
      ['2026-12-07', '09:00'],
      ['2026-12-07', null],
      ['2026-12-01', '10:00'],
    ]);
    expect(december).toMatchObject({ count: 3, totalCents: 3 * 7_708_215, isCurrent: true });
    const november = await monthOf(get, '?month=2026-11');
    expect(november).toMatchObject({ month: '2026-11', isCurrent: false, count: 1 });
    expect(november.firstMonth).toBe('2026-11');
  });

  it('purchases-E07: un mes sin compras no tiene ninguna y vale $ 0,00; sin ninguna compra, no hay primer mes', async () => {
    const { save, get } = await purchasesServer();
    expect(await monthOf(get, '?month=2026-10')).toMatchObject({
      count: 0,
      totalCents: 0,
      purchases: [],
      firstMonth: null,
    });
    await save(diarcoRead());
    expect(await monthOf(get, '?month=2026-10')).toMatchObject({ count: 0, firstMonth: '2026-12' });
  });

  it('una que no cierra lleva su marca con la tolerancia vigente', async () => {
    const { save, get } = await purchasesServer();
    await save({ ...diarcoRead(), totalCents: 7_708_215 + 30_000 });
    expect((await monthOf(get)).purchases[0]?.notBalancedByCents).toBe(30_000);
  });

  it('una sin sucursal se lista sin sucursal (05 · R2.3)', async () => {
    const { save, get } = await purchasesServer();
    await save({ ...diarcoRead(), branch: { number: null, address: null } });
    expect((await monthOf(get)).purchases[0]?.branch).toBeNull();
  });

  it('un mes posterior al en curso o mal escrito no se pide; sin sesión, tampoco', async () => {
    const { get, server } = await purchasesServer();
    for (const month of ['2027-01', '2026-13', 'diciembre']) {
      const response = await get(`/api/purchases?month=${month}`);
      expect(response.status).toBe(422);
      expect(await response.json()).toEqual({ error: 'bad-month' });
    }
    expect((await server.request('/api/purchases')).status).toBe(401);
  });
});
