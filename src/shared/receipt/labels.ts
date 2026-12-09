// Cómo se nombra lo leído de un ticket, igual en la revisión y en la pantalla Repetido (03 ·
// pantallas 3 y 4): el comercio por su nombre o, sin nombre, por su CUIT; la sucursal por su número
// y su dirección. Nulo, lo que no se leyó.
import type { ReadPurchase } from '../contracts/receipt-reader.ts';
import { formatTaxId } from '../tax-id/index.ts';

export const storeText = (store: ReadPurchase['store']) =>
  store.tradeName ?? (store.taxId === null ? null : formatTaxId(store.taxId));

export const branchText = (branch: ReadPurchase['branch']) =>
  [branch.number, branch.address].filter((part) => part !== null).join(' · ') || null;
