// Los tiempos y topes de entrar (ADR-012): iguales en todos los ambientes, por eso no van en el .env.
const minute = 60_000;

export const signInSettings = {
  // 12 horas sin pedidos o 24 desde que se entró; el último uso se escribe como mucho una vez por
  // minuto.
  sessions: { idleMs: 12 * 60 * minute, maxMs: 24 * 60 * minute, touchEveryMs: minute },
  // Lo que vale el `nonce` de Google y un desafío de la huella.
  googleNonceMs: 10 * minute,
  challengeMs: 2 * minute,
  // Cuántos de un solo uso puede haber vivos: los pide cualquiera, sin sesión.
  maxLive: 100,
  // Los intentos de entrar por dirección y por dispositivo.
  attempts: { max: 10, windowMs: minute },
  // Cuánto se puede volver atrás «Quitar» una huella (00 · R3.5): después se borra.
  undoMs: minute,
  // Cómo se llama el sitio en el aviso de la huella del celular.
  relyingPartyName: 'Super Tickets',
};
