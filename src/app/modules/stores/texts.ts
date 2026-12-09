// Los textos de Comercios y de un comercio (05 · pantallas 1 y 2; maqueta 3), en castellano.
export const texts = {
  screen: 'Comercios',
  store: 'Comercio',
  loading: 'Cargando los comercios',
  failed: 'No se pudo traer los comercios. Revisá la conexión.',
  storeLoading: 'Cargando el comercio',
  storeFailed: 'No se pudo traer el comercio. Revisá la conexión.',
  storeGone: 'Este comercio ya no existe: se borraron sus compras.',
  retry: 'Reintentar',
  none: 'Los comercios aparecen solos cuando cargás un ticket',
  purchases: (count: number) => `${count} ${count === 1 ? 'compra' : 'compras'}`,
  last: (date: string) => `última ${date}`,
  name: 'Nombre',
  taxId: 'CUIT',
  noTaxId: 'Sin CUIT',
  branches: 'Sucursales',
  noBranches: 'Sus tickets no dicen el local.',
  withoutBranch: (count: number) =>
    `${count} ${count === 1 ? 'compra sin sucursal' : 'compras sin sucursal'}: el ticket no decía el local.`,
};
