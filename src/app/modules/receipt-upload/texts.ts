// Los textos de cargar un ticket (03 · pantallas 1 y 2), en castellano.
import type {
  Notice,
  PendingReceipt,
  SavedNotice,
} from '@super-tickets/shared/contracts/receipt-upload';
import { formatListDate, formatMoney } from '@super-tickets/shared/format';
import type { ReviewReason, ReviewReasonCode } from '@super-tickets/shared/receipt';

// Por qué está para revisar (R4.1), como sigue a «Para revisar: ».
const reasons: Record<Exclude<ReviewReasonCode, 'not-balanced'>, string> = {
  manual: 'lectura incompleta: completá lo que falta',
  'missing-store': 'falta el comercio',
  'missing-date': 'falta la fecha',
  'missing-total': 'falta el total',
  'line-mismatch': 'un renglón no da: cantidad por precio no es el importe',
  unread: 'hay datos sin leer',
  'unit-count': 'la cantidad de unidades no coincide',
  'footer-discount': 'los descuentos del pie no coinciden',
  'qr-tax-id': 'el CUIT lo corrigió el QR',
  'qr-date': 'la fecha la corrigió el QR',
  'qr-number': 'el número lo corrigió el QR',
  'qr-total': 'el total lo corrigió el QR',
  'future-date': 'la fecha es futura',
  'old-date': 'la fecha es de hace más de un año',
  'no-tax-id': 'el ticket no trae CUIT: elegí el comercio',
};

const products = (count: number) => `${count} ${count === 1 ? 'producto' : 'productos'}`;
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const savedCount = (count: number) =>
  count === 1 ? 'Se guardó 1 ticket' : `Se guardaron ${count} tickets`;
const arrived = (counts: number[]) => {
  const total = counts.reduce((sum, count) => sum + count, 0);
  return total === 1 ? 'Llegó 1 ticket por mail' : `Llegaron ${total} tickets por mail`;
};

export const texts = {
  appName: 'Super Tickets',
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
  denied: 'Super Tickets no tiene permiso para usar la cámara',
  deniedAfter: 'Después volvé y tocá «Cargar ticket».',
  // Los tickets en curso (pantalla 2).
  pendingTitle: 'Tickets en curso',
  reading: 'Leyendo…',
  steps: ['Comercio y fecha', 'Productos y descuentos', 'Comprobar el total'],
  keepUploading: 'Podés seguir cargando otros tickets.',
  toReview: (reason: ReviewReason | null) =>
    reason === null
      ? 'Para revisar'
      : `Para revisar: ${reason.code === 'not-balanced' ? `no cierra por ${formatMoney(reason.cents as number)}` : reasons[reason.code]}`,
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
    // Un mail de Carlos que no es un ticket (03 · R3.6).
    'mail-not-a-receipt': 'No se pudo leer este ticket: el mail no trae un ticket',
    blurry: 'No se pudo leer este ticket: la foto está borrosa',
    cut: 'No se pudo leer este ticket: la foto está cortada',
    refused: 'No se pudo leer este ticket',
    invalid: 'No se pudo leer este ticket',
    'too-long':
      'No se pudo leer: el PDF tiene más de 20 páginas; mandá solo las páginas del ticket',
    'too-large': 'No se pudo leer: el PDF pesa más de 20 MB; mandá solo las páginas del ticket',
  },
  uploaded: (when: string, photos: number) =>
    `Cargado ${when} · ${photos} ${photos === 1 ? 'foto' : 'fotos'}`,
  byMail: (when: string) => `Cargado ${when} · por mail`,
  justNow: 'recién',
  today: (time: string) => `hoy ${time}`,
  yesterday: (time: string) => `ayer ${time}`,
  retry: 'Reintentar',
  another: 'Sacar otra',
  manual: 'Completar a mano',
  manualFailed: 'No se pudo abrir para completar. Revisá la conexión.',
  discard: 'Descartar',
  discardQuestion: '¿Descartar este ticket?',
  discardDetail: 'Se borra la foto y no se guarda nada.',
  discardCancel: 'Cancelar',
  // El aviso de lo que se guardó solo (R2.3, R2.6); la marca del comercio va después de «Guardada: ».
  savedLead: 'Guardada: ',
  saved: (summary: SavedNotice['summary'], today: string) =>
    [
      `${texts.savedLead}${summary.storeName}`,
      formatListDate(summary.date, today),
      formatMoney(summary.totalCents),
      products(summary.productCount),
      summary.notBalancedByCents === null
        ? 'Las cuentas cierran'
        : `No cierra por ${formatMoney(summary.notBalancedByCents)}`,
    ].join(' · '),
  // Varios avisos juntos (R2.6): cuántos se guardaron (o cuántos llegaron por mail, si no se guardó
  // ninguno) y cuántos quedaron para revisar, repetidos o sin poder leerse.
  manyNotices: (counts: Record<Notice['kind'], number>) =>
    [
      counts.saved > 0 ? savedCount(counts.saved) : arrived(Object.values(counts)),
      counts['to-review'] > 0 ? `${counts['to-review']} para revisar` : null,
      counts.duplicate > 0 ? plural(counts.duplicate, 'repetido', 'repetidos') : null,
      counts.failed > 0 ? plural(counts.failed, 'no se pudo leer', 'no se pudieron leer') : null,
    ]
      .filter((part) => part !== null)
      .join(' · '),
  // Uno repetido (R5): la compra guardada; si ya no está, solo «Repetido».
  duplicate: (previous: PendingReceipt['duplicate'], today: string) =>
    previous === null
      ? 'Repetido'
      : `Repetido: ${previous.store} · ${formatListDate(previous.date, today)} · ${formatMoney(previous.totalCents)}`,
  see: 'Ver',
};
