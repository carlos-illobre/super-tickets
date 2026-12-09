// Los comercios y sus sucursales al guardar una compra (05 · R1.1, R1.2, R1.6, R1.7, R2.1–R2.3): se
// crean solos con su primera compra, por su CUIT, con el nombre del encabezado; la sucursal, por su
// número o, sin número, por su dirección; y cómo se muestra cada compra: su cadena, su inicial y su
// color.
import type { Kysely } from 'kysely';
import { describe, expect, it } from 'vitest';
import { testServer } from '../../testing/server.ts';
import { noStoreFacts } from '../../testing/stores.ts';
import { type StoreInput, storesModule } from './index.ts';
import type { DB } from './tables.generated.ts';

const diarco: StoreInput = {
  taxId: '30607371799',
  tradeName: 'Diarco Barrio',
  branchNumber: '383',
  branchAddress: 'Av. San Martín 546',
};

async function setup() {
  const { module, stores } = storesModule(noStoreFacts);
  const server = await testServer([module]);
  const db = server.platform.db as Kysely<DB>;
  const resolve = (input: StoreInput) => stores.resolve(input, server.platform.db);
  const rows = async () => ({
    stores: await db.selectFrom('stores.stores').select(['tax_id', 'name']).execute(),
    branches: await db.selectFrom('stores.branches').select(['name']).orderBy('name').execute(),
  });
  return { stores, server, db, resolve, rows };
}

describe('crear comercios y sucursales al guardar', () => {
  it('stores-E01: el primer ticket de Diarco Barrio crea el comercio con su CUIT y la sucursal «383 · Av. San Martín 546»', async () => {
    const { resolve, rows, stores } = await setup();
    const { storeId, branchId } = await resolve(diarco);
    expect(await rows()).toEqual({
      stores: [{ tax_id: '30607371799', name: 'Diarco Barrio' }],
      branches: [{ name: '383 · Av. San Martín 546' }],
    });
    const branches = await stores.branchNames([branchId as string]);
    expect(branches.get(branchId as string)).toBe('383 · Av. San Martín 546');
    expect(await stores.branchNames([])).toEqual(new Map());
    const summaries = await stores.summaries([storeId]);
    expect(summaries.get(storeId)).toEqual({
      name: 'Diarco Barrio',
      readName: 'Diarco Barrio',
      taxId: '30607371799',
    });
  });

  it('stores-E02: un ticket de un Diarco mayorista con el mismo CUIT va al mismo comercio, con su sucursal', async () => {
    const { resolve, rows } = await setup();
    const first = await resolve(diarco);
    const second = await resolve({
      ...diarco,
      tradeName: 'Diarco',
      branchNumber: '12',
      branchAddress: 'Ruta 8 km 50',
    });
    expect(second.storeId).toBe(first.storeId);
    expect(second.branchId).not.toBe(first.branchId);
    expect((await rows()).branches).toEqual([
      { name: '12 · Ruta 8 km 50' },
      { name: '383 · Av. San Martín 546' },
    ]);
    // El mismo número es la misma sucursal, aunque la dirección se lea distinto.
    expect((await resolve({ ...diarco, branchAddress: 'San Martin 546' })).branchId).toBe(
      first.branchId,
    );
  });

  it('stores-E04: un comercio con otro nombre sigue con ese nombre aunque llegue otro ticket que diga «Diarco Barrio»', async () => {
    const { resolve, db, rows } = await setup();
    await resolve(diarco);
    await db.updateTable('stores.stores').set({ name: 'Diarco' }).execute();
    await resolve(diarco);
    expect((await rows()).stores).toEqual([{ tax_id: '30607371799', name: 'Diarco' }]);
  });

  it('stores-E05: sin número en el ticket, «AV SAN MARTIN 546» va a la sucursal «Av. San Martín 546»', async () => {
    const { resolve } = await setup();
    const address = { ...diarco, branchNumber: null };
    const first = await resolve(address);
    expect((await resolve({ ...address, branchAddress: 'AV SAN MARTIN 546' })).branchId).toBe(
      first.branchId,
    );
  });

  it('stores-E07: un ticket que no dice el local queda «sin sucursal»', async () => {
    const { resolve, rows } = await setup();
    const result = await resolve({ ...diarco, branchNumber: null, branchAddress: null });
    expect(result.branchId).toBeNull();
    expect((await rows()).branches).toEqual([]);
  });

  it('un ticket sin CUIT va al comercio sin CUIT del mismo nombre (05 · R1.4); uno sin nombre se llama por su CUIT', async () => {
    const { resolve, stores } = await setup();
    const almacen = {
      taxId: null,
      tradeName: 'Almacén Don José',
      branchNumber: null,
      branchAddress: null,
    };
    const first = await resolve(almacen);
    expect((await resolve({ ...almacen, tradeName: 'ALMACEN DON JOSE' })).storeId).toBe(
      first.storeId,
    );
    const nameless = await resolve({ ...diarco, tradeName: null });
    expect((await stores.summaries([nameless.storeId])).get(nameless.storeId)?.name).toBe(
      '30-60737179-9',
    );
    expect(await stores.summaries([])).toEqual(new Map());
  });
});
