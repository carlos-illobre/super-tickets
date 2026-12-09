// La forma de lo que sale por /api/stores (diseño de stores): la lista para elegir el comercio de un
// ticket en la revisión (05 · R1.4; 03 · R4.3), la lista de Comercios y un comercio con sus
// sucursales (05 · pantallas 1 y 2). Lo valida la aplicación al leerla.
import * as z from 'zod/mini';
import { chain } from './purchases.ts';

export const storeChoice = z.object({
  id: z.string(),
  name: z.string(),
  taxId: z.nullable(z.string()),
});
export type StoreChoice = z.infer<typeof storeChoice>;

// GET /api/stores/choices: todos los comercios, por nombre.
export const storeChoicesResponse = z.object({ stores: z.array(storeChoice) });

// GET /api/stores: los comercios con compras, por nombre, con su marca (la cadena que los creó, con
// el nombre que tienen: R1.6, R1.7), cuántas compras y la fecha de la última.
export const storeRow = z.object({
  id: z.string(),
  name: z.string(),
  mark: chain,
  purchaseCount: z.number(),
  lastPurchaseDate: z.string(),
});
export type StoreRow = z.infer<typeof storeRow>;
export const storeList = z.object({ today: z.string(), stores: z.array(storeRow) });
export type StoreList = z.infer<typeof storeList>;

export const branchRow = z.object({
  id: z.string(),
  name: z.string(),
  purchaseCount: z.number(),
  lastPurchaseDate: z.string(),
  version: z.number(),
});
export type BranchRow = z.infer<typeof branchRow>;

// El comercio: su nombre, su CUIT, su marca y las cadenas de sus compras, por nombre (R1.7).
export const store = z.object({
  id: z.string(),
  name: z.string(),
  taxId: z.nullable(z.string()),
  mark: chain,
  chains: z.array(z.string()),
  version: z.number(),
});
export type Store = z.infer<typeof store>;

// GET /api/stores/:id: el comercio, sus sucursales por nombre y cuántas compras no tienen sucursal.
export const storeDetail = z.object({
  today: z.string(),
  store,
  branches: z.array(branchRow),
  withoutBranchCount: z.number(),
});
export type StoreDetail = z.infer<typeof storeDetail>;

// PATCH /:id y PATCH /branches/:id: el nombre nuevo, con la versión que se vio (R1.3, R2.4). Devuelve
// cómo quedó y el cambio inverso, listo para mandar con «Deshacer».
export const maxNameLength = 80;
export const renameBody = z.object({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(maxNameLength)),
  version: z.int(),
});
export type RenameBody = z.infer<typeof renameBody>;
const renamed = z.object({ id: z.string(), name: z.string(), version: z.number() });
export const renameStoreResult = z.object({ store: renamed, undo: renameBody });
export const renameBranchResult = z.object({ branch: renamed, undo: renameBody });
export type Renamed = z.infer<typeof renamed>;

// POST /branches/merge: las compras de `removeId` pasan a `keepId`, que queda con `keepName`, el
// nombre de una de las dos (R2.5).
export const mergeBranchesBody = z.object({
  keepId: z.uuid(),
  removeId: z.uuid(),
  keepName: z.string(),
});
export type MergeBranchesBody = z.infer<typeof mergeBranchesBody>;
export const mergeBranchesResult = z.object({ branch: renamed });
