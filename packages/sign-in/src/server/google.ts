// La verificación del pase de Google (ADR-012 de Super Tickets; ADR-006 de Ferrebress): firma con las
// llaves de Google, emisor, destinatario igual al cliente, vencimiento, correo verificado y que traiga
// un `nonce`. Que el `nonce` sea uno que dio el servidor, y que la cuenta pueda entrar, lo decide
// quien llama.
import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose';

export const googleIssuer = 'https://accounts.google.com';
// Las llaves públicas con que firma Google; jose las baja recién al verificar el primer pase y las
// guarda.
export const googleKeys = (): JWTVerifyGetKey =>
  createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export type GoogleIdentity = { subject: string; email: string; nonce: string };
export type GoogleVerifier = { clientId: string; keys: JWTVerifyGetKey };

export async function verifyGoogleCredential(
  credential: string,
  { clientId, keys }: GoogleVerifier,
): Promise<GoogleIdentity | undefined> {
  try {
    const { payload } = await jwtVerify(credential, keys, {
      // Google firma con uno de los dos nombres de su emisor.
      issuer: [googleIssuer, 'accounts.google.com'],
      audience: clientId,
      algorithms: ['RS256'],
    });
    const { sub, email, email_verified: verified, nonce } = payload;
    if (!sub || typeof email !== 'string' || verified !== true || typeof nonce !== 'string')
      return undefined;
    return { subject: sub, email, nonce };
  } catch {
    return undefined;
  }
}
