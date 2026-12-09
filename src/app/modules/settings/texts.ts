// Los textos de Configuración (08; maqueta 3), en castellano.
export const texts = {
  screen: 'Configuración',
  trustedDevices: 'Celulares con la huella',
  thisDevice: 'este',
  since: (date: string) => `Habilitado el ${date}`,
  lastUsed: (when: string) => `Último uso: ${when}`,
  today: (time: string) => `hoy, ${time}`,
  remove: 'Quitar',
  removed: (name: string) => `Se quitó la huella de ${name}`,
  undo: 'Deshacer',
  none: 'Ningún celular entra con la huella.',
  trustHere: 'Usar la huella en este celular',
  failed: 'No se pudo traer la configuración. Revisá la conexión.',
  retry: 'Reintentar',
  // Lo que cuesta leer tickets (08 · R3; pantalla 2).
  costs: 'Lo que cuesta leer tickets',
  noReadings: 'Todavía no se leyó ningún ticket',
  noReadingsThisMonth: 'Todavía no se leyó ningún ticket este mes',
  readingCount: (count: number) => `${count} ${count === 1 ? 'lectura' : 'lecturas'}`,
  withAi: (count: number) => `${count} ${count === 1 ? 'lectura' : 'lecturas'} con la IA`,
  images: (count: number) => `${count} ${count === 1 ? 'imagen' : 'imágenes'}`,
  readers: { ai: 'IA', ocr: 'OCR' },
  endings: {
    'pending-review': 'Para revisar',
    saved: 'Compra guardada',
    failed: 'No se pudo leer',
    discarded: 'Descartado',
    'purchase-deleted': 'Compra borrada',
  },
  // La tolerancia (08 · R2; maqueta 3, `tolerance`).
  tolerance: 'Tolerancia para que un ticket cierre',
  toleranceHint:
    'Si los renglones menos los descuentos difieren del total impreso hasta este monto, el ticket cierra y se guarda solo.',
  toleranceTitle: 'Tolerancia',
  toleranceLabel: 'Monto entero, en pesos',
  toleranceNote:
    'Cuánto puede no cerrar un ticket y darse igual por bueno. Vale también para las compras ya guardadas.',
  toleranceRange: 'La tolerancia va de $ 0 a $ 100.000',
  toleranceChanged: (amount: string) => `Tolerancia: ${amount}`,
  toleranceFailed: 'No se pudo cambiar la tolerancia. Revisá la conexión.',
  changedElsewhere: 'Cambió en otro celular: se ve como quedó.',
  done: 'Listo',
  close: 'Cerrar',
  // Los tickets por mail (08 · R5.1; maqueta 3).
  mail: 'Tickets por mail',
  copy: 'Copiar',
  mailHint:
    'Reenviá a esta dirección el mail del ticket. Solo se aceptan los que reenviás desde tu dirección; si el mail trae PDF, cada PDF es un ticket.',
  copied: 'Dirección copiada',
  copyFailed: 'No se pudo copiar: tocá la dirección y copiala a mano.',
  // El tema (08 · R6.1; maqueta 3).
  theme: 'Tema',
  dark: 'Oscuro',
  themeHint: 'La primera vez toma el del celular; después vale lo que elijas acá.',
  costsFailed: 'No se pudo traer lo que cuesta leer tickets. Revisá la conexión.',
};
