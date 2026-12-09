// Los textos de cargar un ticket (03 · pantallas 1 y 2), en castellano.
import type { Notice } from '@supermercado/shared/contracts/receipt-upload';
import { formatListDate, formatMoney } from '@supermercado/shared/format';

const products = (count: number) => `${count} ${count === 1 ? 'producto' : 'productos'}`;

export const texts = {
  appName: 'Supermercado',
  upload: 'Cargar ticket',
  uploadNeedsConnection: 'Hace falta conexión para cargar un ticket',
  camera: 'Cámara',
  part: (number: number) => `Parte ${number}`,
  guide: 'Que el ticket entre derecho en el marco',
  shoot: 'Sacar la foto',
  cancel: 'Cancelar',
  back: 'Volver',
  retake: 'Volver a sacar',
  addPart: 'Agregar otra parte',
  read: (count: number) => `Leer ticket · ${count} ${count === 1 ? 'foto' : 'fotos'}`,
  partsTitle: 'Partes del ticket',
  partsIntro:
    'En orden, de arriba hacia abajo. Lo que se repite entre dos fotos se cuenta una sola vez.',
  repeat: 'Repetir',
  remove: 'Borrar',
  removePart: (number: number) => `Borrar la parte ${number}`,
  repeatPart: (number: number) => `Repetir la parte ${number}`,
  partLimit: 'Llegaste al tope de 20 fotos por ticket: leé este y cargá el resto como otro ticket',
  photoFailed: 'No se pudo sacar la foto. Probá de nuevo.',
  denied: 'Supermercado no tiene permiso para usar la cámara',
  deniedAfter: 'Después volvé y tocá «Cargar ticket».',
  // Los tickets en curso (pantalla 2).
  pendingTitle: 'Tickets en curso',
  reading: 'Leyendo…',
  steps: ['Comercio y fecha', 'Productos y descuentos', 'Comprobar el total'],
  keepUploading: 'Podés seguir cargando otros tickets.',
  toReview: 'Para revisar',
  noStoreNorTotal: 'Sin comercio ni total',
  sendFailed: 'No se pudo mandar el ticket',
  closedWhileSending: 'Se cerró la aplicación antes de mandar las fotos: sacá las fotos de nuevo',
  readFailed: {
    'no-credit':
      'No se pudo leer: la cuenta de la IA no tiene saldo: cargale saldo y tocá Reintentar',
    'no-key': 'No se pudo leer: falta configurar la clave de la IA en el servidor',
    unavailable: 'No se pudo leer: la IA no responde',
    timeout: 'No se pudo leer: tardó demasiado',
    'not-a-receipt': 'No se pudo leer este ticket: la foto no parece un ticket',
    blurry: 'No se pudo leer este ticket: la foto está borrosa',
    cut: 'No se pudo leer este ticket: la foto está cortada',
    refused: 'No se pudo leer este ticket',
    invalid: 'No se pudo leer este ticket',
  },
  uploaded: (when: string, photos: number) =>
    `Cargado ${when} · ${photos} ${photos === 1 ? 'foto' : 'fotos'}`,
  byMail: (when: string) => `Cargado ${when} · por mail`,
  justNow: 'recién',
  today: (time: string) => `hoy ${time}`,
  yesterday: (time: string) => `ayer ${time}`,
  retry: 'Reintentar',
  another: 'Sacar otra',
  discard: 'Descartar',
  discardQuestion: '¿Descartar este ticket?',
  discardDetail: 'Se borra la foto y no se guarda nada.',
  discardCancel: 'Cancelar',
  // El aviso de lo que se guardó solo (R2.3, R2.6).
  saved: (summary: Notice['summary'], today: string) =>
    [
      `Guardada: ${summary.storeName}`,
      formatListDate(summary.date, today),
      formatMoney(summary.totalCents),
      products(summary.productCount),
      summary.notBalancedByCents === null
        ? 'Las cuentas cierran'
        : `No cierra por ${formatMoney(summary.notBalancedByCents)}`,
    ].join(' · '),
  savedMany: (count: number) => `Se guardaron ${count} tickets`,
  see: 'Ver',
};
