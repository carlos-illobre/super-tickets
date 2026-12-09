// Los eventos que publica stores dentro de la transacción de unir dos sucursales (arquitectura, «Lo que
// escriben en las compras va por eventos»): «sucursales unidas» lo escucha purchases, que pasa las
// compras de una a la otra (05 · R2.5).
export type StoreEvents = {
  'branches-merged': { keepId: string; removeId: string };
};
