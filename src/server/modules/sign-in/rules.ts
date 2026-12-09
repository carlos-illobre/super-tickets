// Las reglas de entrar (01 · R1, R2.3, R4.2), sin tecnología: quién puede entrar con Google, quién
// puede habilitar la huella y hasta cuándo se puede volver atrás «Quitar».

// `first-time`: es la cuenta y todavía no había entrado; su `sub` se guarda y desde ahí tiene que
// coincidir, aunque cambie el correo de la cuenta de Google.
export type OwnerCheck = 'allowed' | 'first-time' | 'not-allowed';

export function checkOwner(
  identity: { subject: string; email: string },
  ownerEmail: string,
  storedSubject: string | null,
): OwnerCheck {
  if (identity.email.toLowerCase() !== ownerEmail.toLowerCase()) return 'not-allowed';
  if (storedSubject === null) return 'first-time';
  return storedSubject === identity.subject ? 'allowed' : 'not-allowed';
}

// La huella se habilita en el mismo dispositivo de una sesión abierta con Google (R2.3), y solo si
// ese dispositivo no tiene ya una.
export const canTrustDevice = (
  session: { method: 'google' | 'passkey'; deviceId: string },
  deviceId: string,
  hasPasskey: boolean,
): boolean => session.method === 'google' && session.deviceId === deviceId && !hasPasskey;

// Desde cuándo una huella quitada todavía se puede volver atrás, y hasta cuándo se puede volver
// atrás una que se quita ahora (00 · R3.5).
export const undoSince = (now: Date, undoMs: number): Date => new Date(now.getTime() - undoMs);
export const undoUntil = (removedAt: Date, undoMs: number): Date =>
  new Date(removedAt.getTime() + undoMs);
