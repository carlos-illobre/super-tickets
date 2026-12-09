// Borrar una compra (04 · R5; diseño de purchases): con sus renglones, descuentos y copias, y lo que
// solo ella usaba queda sin compras (R5.2; 06 · R1.7; 05 · R1.5). También lo usa el reemplazo de una
// repetida (03 · R5.4), sin versión.
import { Refused } from '@carlos-illobre/server-kit';
import type { Transaction } from 'kysely';
import { editableOf } from './correct-data.ts';
import { type Db, deletePurchase } from './data.ts';
import { markLeftovers, type OrphanDeps } from './orphans.ts';

// Dice si estaba.
export async function dropPurchase(
  trx: Transaction<unknown>,
  id: string,
  deps: OrphanDeps,
  version?: number,
) {
  const db = trx as unknown as Db;
  const before = await editableOf(db, id);
  if (before === undefined) return false;
  if (version !== undefined && before.version !== version) throw new Refused(409, 'stale');
  await deletePurchase(db, id);
  await markLeftovers(trx, before, null, deps);
  return true;
}
