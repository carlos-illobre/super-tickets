// La huella con WebAuthn (ADR-012 de Super Tickets; tomado de Ferrebress): armar los pedidos para el
// navegador, verificar sus respuestas y leer de ellas el desafío y la credencial. Siempre con la
// verificación de la persona (la huella o la cara, no solo tocar), ES256 y credencial residente.
import {
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { decodeClientDataJSON } from '@simplewebauthn/server/helpers';

const es256 = -7;

// El sitio: su dominio (el identificador de la huella), su nombre y su origen.
export type RelyingParty = { id: string; name: string; origin: string };

// Una huella guardada, como la necesita la verificación.
export type Passkey = {
  credentialId: string;
  publicKey: Uint8Array;
  counter: number;
  transports: string[];
};

const transportsOf = (passkey: Passkey) => passkey.transports as AuthenticatorTransport[];

export const registrationOptions = (
  rp: RelyingParty,
  options: { challenge: string; userId: string; userName: string; exclude: Passkey[] },
) =>
  generateRegistrationOptions({
    rpName: rp.name,
    rpID: rp.id,
    userName: options.userName,
    userID: new TextEncoder().encode(options.userId),
    challenge: Buffer.from(options.challenge, 'base64url'),
    attestationType: 'none',
    excludeCredentials: options.exclude.map((passkey) => ({
      id: passkey.credentialId,
      transports: transportsOf(passkey),
    })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    supportedAlgorithmIDs: [es256],
  });

export const authenticationOptions = (
  rp: RelyingParty,
  options: { challenge: string; allow: Passkey[] },
) =>
  generateAuthenticationOptions({
    rpID: rp.id,
    challenge: Buffer.from(options.challenge, 'base64url'),
    allowCredentials: options.allow.map((passkey) => ({
      id: passkey.credentialId,
      transports: transportsOf(passkey),
    })),
    userVerification: 'required',
  });

const expected = (rp: RelyingParty, challenge: string) => ({
  expectedChallenge: challenge,
  expectedOrigin: rp.origin,
  expectedRPID: rp.id,
  requireUserVerification: true,
});

// La huella nueva, o nada si la respuesta no cierra.
export async function verifyRegistration(
  rp: RelyingParty,
  response: unknown,
  challenge: string,
): Promise<Passkey | undefined> {
  try {
    const { registrationInfo } = await verifyRegistrationResponse({
      response: response as RegistrationResponseJSON,
      ...expected(rp, challenge),
      supportedAlgorithmIDs: [es256],
    });
    // Sin verificar, la biblioteca no trae la credencial.
    if (!registrationInfo) return undefined;
    const { credential } = registrationInfo;
    return {
      credentialId: credential.id,
      publicKey: credential.publicKey,
      counter: credential.counter,
      transports: credential.transports ?? [],
    };
  } catch {
    return undefined;
  }
}

// El contador nuevo, o nada si la firma, el origen, el desafío o la verificación no cierran. Un
// contador que se queda en 0 (las huellas que se sincronizan entre celulares) se acepta.
export async function verifyAuthentication(
  rp: RelyingParty,
  response: unknown,
  challenge: string,
  passkey: Passkey,
): Promise<number | undefined> {
  try {
    const result = await verifyAuthenticationResponse({
      response: response as AuthenticationResponseJSON,
      ...expected(rp, challenge),
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: passkey.counter,
        transports: transportsOf(passkey),
      },
    });
    return result.verified ? result.authenticationInfo.newCounter : undefined;
  } catch {
    return undefined;
  }
}

// El desafío que firmó el navegador y la credencial con que lo firmó, o nada si la respuesta no se
// puede leer: así se busca el desafío y la huella antes de verificar.
export function readResponse(
  response: unknown,
): { challenge: string; credentialId: string } | undefined {
  try {
    const { id, response: inner } = response as {
      id: unknown;
      response: { clientDataJSON: string };
    };
    const { challenge } = decodeClientDataJSON(inner.clientDataJSON);
    return typeof id === 'string' && typeof challenge === 'string'
      ? { challenge, credentialId: id }
      : undefined;
  } catch {
    return undefined;
  }
}
