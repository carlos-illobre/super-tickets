// Lo que stores lee de las compras (arquitectura, «Lo que products y stores necesitan de las
// compras»): lo declara acá y main.ts lo conecta con la fachada de purchases, que depende de stores y
// no se puede importar sin un ciclo.

// Cuántas compras tiene un comercio, la fecha de la última y las cadenas impresas en sus tickets
// (05 · pantalla 1; R1.7).
export type StoreStats = {
  storeId: string;
  purchaseCount: number;
  lastPurchaseDate: string;
  tradeNames: (string | null)[];
};

// Cuántas compras tiene cada sucursal de un comercio y la fecha de la última, y cuántas no tienen
// sucursal (05 · pantalla 2).
export type BranchStats = {
  branches: { branchId: string; purchaseCount: number; lastPurchaseDate: string }[];
  withoutBranchCount: number;
};

export type PurchaseFacts = {
  // Las de esos comercios o, sin ids, las de todos.
  storeStats(ids: readonly string[] | null): Promise<StoreStats[]>;
  branchStats(storeId: string): Promise<BranchStats>;
};
