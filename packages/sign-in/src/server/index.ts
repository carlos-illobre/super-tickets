// Entrar con Google y con la huella, del lado del servidor, para una aplicación con su propia base
// (ADR-012 de Super Tickets; ADR-006 y ADR-015 de Ferrebress): verificar el pase de Google, armar y
// verificar la huella, las sesiones opacas con su cookie y su memoria, lo de un solo uso con su tope
// y los intentos. Qué cuenta puede entrar y dónde se guarda cada cosa lo decide quien lo usa.
export { createAttempts } from './attempts.ts';
export { clearSessionCookie, readSessionCookie, writeSessionCookie } from './cookie.ts';
export {
  type GoogleIdentity,
  type GoogleVerifier,
  googleIssuer,
  googleKeys,
  verifyGoogleCredential,
} from './google.ts';
export { createOneUse, type OneUse, type OneUseData } from './one-use.ts';
export {
  authenticationOptions,
  type Passkey,
  type RelyingParty,
  readResponse,
  registrationOptions,
  verifyAuthentication,
  verifyRegistration,
} from './passkeys.ts';
export {
  createSessions,
  isExpired,
  newToken,
  type Session,
  type SessionData,
  type SessionLimits,
  type Sessions,
  tokenHash,
} from './sessions.ts';
