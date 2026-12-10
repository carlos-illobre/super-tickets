// Sin conexión con la aplicación abierta (00 · R3.2): arriba, «Sin conexión» y de cuándo son los
// datos, con la hora de la última respuesta del servidor en la hora de Argentina.
import { formatListDate } from '@super-tickets/shared/format';
import { localDate, localTime } from '@super-tickets/shared/time';

// «hoy 10:45»; de otro día, «07/12 10:45».
export function lastUpdateText(at: Date, now: Date): string {
  const day = localDate(at);
  const today = localDate(now);
  return `${day === today ? 'hoy' : formatListDate(day, today)} ${localTime(at)}`;
}

// El texto de la franja, o nada si hay conexión.
export function offlineText(online: boolean, lastReplyAt: Date | undefined, now: Date) {
  if (online) return undefined;
  return lastReplyAt
    ? `Sin conexión · Última actualización: ${lastUpdateText(lastReplyAt, now)}`
    : 'Sin conexión';
}
