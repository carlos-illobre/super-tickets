// Cambiar el nombre de un producto (06 · R2.1; E07, E08): con la versión que se vio, el nombre nuevo, que
// también encuentra la búsqueda, y el cambio inverso para «Deshacer». Uno marcado sin compras ya no
// existe.
import { Refused } from '@carlos-illobre/server-kit';
import type { RenameBody, RenameResult } from '@super-tickets/shared/contracts/products';
import { renameProduct, shownById } from './data.ts';
import { productOf } from './detail.ts';
import type { ListDeps } from './list.ts';
import { withSearchText } from './rules.ts';

export async function rename(deps: ListDeps, id: string, body: RenameBody): Promise<RenameResult> {
  const [before] = await shownById(deps.db, [id]);
  if (before === undefined) throw new Refused(404, 'not-found');
  const renamed = await renameProduct(deps.db, {
    id,
    version: body.version,
    name: body.name,
    searchText: withSearchText(before.search_text, body.name),
  });
  if (renamed === undefined) throw new Refused(409, 'stale');
  return {
    product: await productOf(deps, renamed),
    undo: { name: before.name, version: renamed.version },
  };
}
