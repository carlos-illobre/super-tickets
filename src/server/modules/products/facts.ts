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

export type ProductItem = {
  purchaseId: string;
  date: string;
  time: string | null;
  storeId: string;
  tradeName: string | null;
  quantityMilli: number | null;
  unitPriceCents: number | null;
  amountCents: number;
  discounts: { name: string | null; amountCents: number }[];
};

export type PurchaseFacts = {
  // Las de esos productos o, sin ids, las de todos.
  productStats(ids: readonly string[] | null): Promise<ProductStats[]>;
  // Los ítems de un producto, de la compra más nueva a la más vieja.
  itemsOfProduct(productId: string): Promise<ProductItem[]>;
};
