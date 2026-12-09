// Lo que products lee de las compras (arquitectura, «Lo que products y stores necesitan de las
// compras»): lo declara acá y main.ts lo conecta con la fachada de purchases, que depende de products
// y no se puede importar sin un ciclo.

export type ProductStats = {
  productId: string;
  purchaseCount: number;
  // Para ordenar del comprado más recientemente al más viejo (R4.2).
  lastBought: string;
  lastUnitPriceCents: number | null;
  storeIds: string[];
};

export type PurchaseFacts = {
  // Las de esos productos o, sin ids, las de todos.
  productStats(ids: readonly string[] | null): Promise<ProductStats[]>;
};
