// Los tiempos de la aplicación: iguales en todos los celulares.
export const appSettings = {
  // Cuánto dura un aviso (00 · R3.5).
  noticeMs: 5000,
  // El de un ticket que se guardó solo (03 · R2.3).
  savedNoticeMs: 8000,
  // Oculta más que esto, se pide entrar de nuevo (01 · R3.2).
  lockAfterMs: 5 * 60_000,
};
