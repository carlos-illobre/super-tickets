// Un Google de prueba: sus llaves se generan en cada corrida y no se guardan. Firma pases como los de
// Google, con lo que cada prueba quiera cambiar. Lo usan las pruebas del paquete y las de quien lo
// usa (el servidor y las de punta a punta).
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { googleIssuer } from '../google.ts';

export type TestGoogle = Awaited<ReturnType<typeof createTestGoogle>>;

type CredentialOptions = { expiresIn?: string; audience?: string; issuer?: string };

export async function createTestGoogle(clientId: string) {
  const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
  const jwk = { ...(await exportJWK(publicKey)), kid: 'test', alg: 'RS256' };
  return {
    keys: createLocalJWKSet({ keys: [jwk] }),
    // La llave pública, para servirla como lo hace Google (las pruebas de punta a punta).
    publicJwk: jwk,
    privateJwk: await exportJWK(privateKey),
    credential(claims: Record<string, unknown>, options: CredentialOptions = {}) {
      return new SignJWT({ email_verified: true, ...claims })
        .setProtectedHeader({ alg: 'RS256', kid: 'test' })
        .setIssuer(options.issuer ?? googleIssuer)
        .setAudience(options.audience ?? clientId)
        .setIssuedAt()
        .setExpirationTime(options.expiresIn ?? '5m')
        .sign(privateKey);
    },
  };
}
