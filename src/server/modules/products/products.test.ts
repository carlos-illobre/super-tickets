// Cada ítem se une con su producto al guardar la compra, o lo crea (06 · R1.1–R1.4, R2): por código de
// barras en cualquier comercio, por código interno o descripción dentro del comercio, con el nombre
// limpio que propuso el lector en la primera compra.
import { createEvents } from '@carlos-illobre/server-kit';
import type { Kysely } from 'kysely';
import { describe, expect, it } from 'vitest';
import { testServer } from '../../testing/server.ts';
import { noStoreFacts } from '../../testing/stores.ts';
import { storesModule } from '../stores/index.ts';
import { type ProductEvents, type ProductInput, productsModule } from './index.ts';
import type { DB } from './tables.generated.ts';

const diarco = '018f0000-0000-7000-8000-000000000001';
const coto = '018f0000-0000-7000-8000-000000000002';

const milk: ProductInput = {
  code: '7790742348302',
  description: 'LECHE LA SERENISIMA ENTERA 1L',
  cleanName: 'Leche La Serenísima entera 1 L',
  unit: 'unit',
};
const steak: ProductInput = {
  code: '17637',
  description: 'BIFE DE CHORIZO X KG',
  cleanName: 'Bife de chorizo',
  unit: 'kg',
};

async function setup() {
  const { module, products } = productsModule({
    stores: storesModule(noStoreFacts).stores,
    facts: { productStats: async () => [], itemsOfProduct: async () => [] },
    events: createEvents<ProductEvents>(),
  });
  const server = await testServer([module]);
  const db = server.platform.db as Kysely<DB>;
  const resolve = (items: ProductInput[], storeId: string) =>
    products.resolveMany(items, storeId, server.platform.db);
  const count = async () =>
    (await db.selectFrom('products.products').select('id').execute()).length;
  return { products, db, resolve, count };
}

describe('el mismo producto', () => {
  it('products-E01: la leche 7790742348302 de Diarco es la misma comprada en Coto con otra descripción', async () => {
    const { resolve } = await setup();
    const [first] = await resolve([milk], diarco);
    const [second] = await resolve([{ ...milk, description: 'LECHE SERENIS. ENT. 1L' }], coto);
    expect(second).toBe(first);
  });

  it('products-E02: 012345678905 y 0012345678905 son el mismo producto', async () => {
    const { resolve } = await setup();
    const [first] = await resolve([{ ...milk, code: '012345678905' }], diarco);
    expect(await resolve([{ ...milk, code: '0012345678905' }], diarco)).toEqual([first]);
  });

  it('products-E03, products-E04: el bife 17637 de Diarco es el mismo en Diarco y otro en Coto', async () => {
    const { resolve } = await setup();
    const [first] = await resolve([steak], diarco);
    expect(await resolve([steak], diarco)).toEqual([first]);
    const [other] = await resolve([steak], coto);
    expect(other).not.toBe(first);
  });

  it('products-E05: sin código, «TOMATE REDONDO X KG» es el «Tomate redondo x kg» de la misma verdulería', async () => {
    const { resolve } = await setup();
    const tomato = {
      code: null,
      description: 'Tomate redondo x kg',
      cleanName: null,
      unit: 'kg' as const,
    };
    const [first] = await resolve([tomato], diarco);
    expect(await resolve([{ ...tomato, description: 'TOMATE REDONDO X KG' }], diarco)).toEqual([
      first,
    ]);
    expect((await resolve([tomato], coto))[0]).not.toBe(first);
  });
});

describe('el nombre y la unidad', () => {
  it('products-E06: un ítem nuevo crea su producto con el nombre limpio y la unidad, sin preguntar', async () => {
    const { resolve, products } = await setup();
    const [id] = (await resolve([steak], diarco)) as [string];
    expect((await products.summaries([id])).get(id)).toEqual({
      name: 'Bife de chorizo',
      unit: 'kg',
    });
  });

  it('products-E08: una compra nueva no le cambia el nombre al producto', async () => {
    const { resolve, products, db } = await setup();
    const [id] = (await resolve([milk], diarco)) as [string];
    await db
      .updateTable('products.products')
      .set({ name: 'Leche entera Serenísima 1 L' })
      .execute();
    await resolve([{ ...milk, cleanName: 'Otra leche' }], diarco);
    expect((await products.summaries([id])).get(id)?.name).toBe('Leche entera Serenísima 1 L');
  });

  it('sin nombre limpio se llama como la descripción; sin descripción ni código, «Sin descripción» y no se une con nada', async () => {
    const { resolve, products } = await setup();
    const unread = { code: null, description: null, cleanName: null, unit: 'unit' as const };
    const ids = (await resolve([{ ...steak, cleanName: null }, unread, unread], diarco)) as [
      string,
      string,
      string,
    ];
    const names = await products.summaries(ids);
    expect(names.get(ids[0])?.name).toBe('BIFE DE CHORIZO X KG');
    expect(names.get(ids[1])?.name).toBe('Sin descripción');
    expect(ids[2]).not.toBe(ids[1]);
    expect(await products.summaries([])).toEqual(new Map());
  });

  it('el mismo producto dos veces en un ticket se crea una sola vez', async () => {
    const { resolve, count } = await setup();
    const ids = await resolve([milk, steak, milk, { ...steak, description: 'otra' }], diarco);
    expect(ids[2]).toBe(ids[0]);
    expect(ids[3]).toBe(ids[1]);
    expect(await count()).toBe(2);
  });
});
