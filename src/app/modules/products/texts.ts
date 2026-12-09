// Los textos de Productos (06 · pantalla 1; maqueta 3), en castellano.
export const texts = {
  screen: 'Productos',
  search: 'Buscar',
  searchPlaceholder: 'Buscar por nombre o código',
  clear: 'Borrar',
  loading: 'Cargando los productos',
  failed: 'No se pudo traer los productos. Revisá la conexión.',
  retry: 'Reintentar',
  none: 'Los productos aparecen solos cuando cargás un ticket',
  noResults: (query: string) => `Ningún producto tiene «${query}»`,
  severalStores: 'varios comercios',
  times: (count: number) => `${count} ${count === 1 ? 'vez' : 'veces'}`,
  per: { unit: 'por un.', kg: 'por kg' },
  noPrice: 'sin precio',
};
