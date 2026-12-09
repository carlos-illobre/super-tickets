// Los eventos que publica products dentro de la transacción de unir dos productos (arquitectura, «Lo
// que escriben en las compras va por eventos»): «productos unidos» lo escucha purchases, que pasa los
// ítems de uno al otro (06 · R3.4).
export type ProductEvents = {
  'products-merged': { keepId: string; removeId: string };
};
