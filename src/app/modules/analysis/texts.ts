// Los textos del análisis (07 · pantallas 1 y 2; 00 · R2.2; maqueta 3), en castellano.
export const texts = {
  // Gastos (pantalla 1).
  screen: 'Gastos',
  loading: 'Cargando los gastos',
  failed: 'No se pudo traer los gastos. Revisá la conexión.',
  retry: 'Reintentar',
  empty: 'Cuando cargues tus tickets vas a ver acá cuánto gastás por mes',
  current: 'en curso',
  inCourse: 'En curso',
  twelveMonths: 'Los últimos 12 meses',
  firstMonthTitle: 'Tu primer mes',
  since: (month: string) => `Desde ${month}`,
  bars: 'Gasto por mes',
  thousands: (value: number) => `${value} mil`,
  purchaseCount: (count: number) => `${count} ${count === 1 ? 'compra' : 'compras'}`,
  monthsAsList: 'Ver los meses en lista',
  seeThem: 'tocá para verlas',
  // La inflación personal (R2).
  inflation: 'Inflación personal',
  oneMoreMonth: 'Hace falta un mes más para comparar',
  oneMoreMonthHint:
    'La inflación personal compara los precios de lo que comprás en un mes con los del mes anterior.',
  coverage: (percent: string) =>
    `Calculada con productos que suman el ${percent} de lo que compraste`,
  nothingToCompare: (previous: string, month: string) =>
    `No hay productos comprados en ${previous} y en ${month} para comparar`,
  accumulated: 'En 12 meses',
  accumulatedDetail: (count: number) => `Acumulada, con ${count} de 12 meses`,
  // De dónde sale la inflación (pantalla 2, R2.8).
  inflationLoading: 'Cargando de dónde sale la inflación',
  inflationFailed: 'No se pudo traer la inflación. Revisá la conexión.',
  against: (month: string) => `contra ${month}`,
  sourceCoverage: [
    'Calculada con productos que suman el ',
    ' de lo que compraste. Cada precio es antes de los descuentos.',
  ],
  products: 'De dónde sale · primero lo que más aportó',
  prices: (before: string, previous: string, now: string, price: string) =>
    `${before}. ${previous} → ${now}. ${price}`,
  // La acumulada abierta en sus meses (R2.6, R2.8).
  accumulatedScreen: 'Inflación en 12 meses',
  chained: ['Encadena los meses que tienen número: ', '.'],
  ofTwelve: (count: number) => `${count} de 12`,
  monthsInside: 'Los meses que la forman',
  noPreviousMonth: 'Sin mes anterior para comparar',
  noProducts: 'Sin productos para comparar',
  monthCoverage: (percent: string) => `Cobertura: ${percent} de lo comprado`,
  noNumber: '—',
  // El gasto del mes (R1.3).
  soFar: 'A esta altura del mes pasado llevabas',
  firstMonth: 'Es tu primer mes: todavía no hay con qué comparar.',
};
