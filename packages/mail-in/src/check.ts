// Probar una casilla (ADR-018 de Super Tickets): entrar y salir, con un tope de tiempo. Si el
// servidor rechaza la entrada, la casilla no aceptó la contraseña; si no, no se pudo llegar.
import type { ImapClient } from './listener.ts';

export type MailboxProblem = 'rejected' | 'unreachable';
export type MailboxCheck = { ok: true } | { ok: false; problem: MailboxProblem };

// ImapFlow marca así la entrada rechazada (usuario o contraseña).
const rejectedLogin = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  (error as { authenticationFailed?: unknown }).authenticationFailed === true;

export async function checkMailbox(
  connect: () => ImapClient,
  timeoutMs = 20_000,
): Promise<MailboxCheck> {
  const client = connect();
  client.on('error', () => undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Se pasó el tiempo')), timeoutMs);
  });
  try {
    await Promise.race([client.connect(), late]);
    return { ok: true };
  } catch (error) {
    return { ok: false, problem: rejectedLogin(error) ? 'rejected' : 'unreachable' };
  } finally {
    clearTimeout(timer);
    await client.logout().catch(() => undefined);
  }
}
