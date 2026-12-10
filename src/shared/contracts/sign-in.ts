// La forma de lo que entra y sale por /api/sign-in (diseño de sign-in; ADR-012). Lo validan el
// servidor al recibir y la aplicación al leer la respuesta.
import * as z from 'zod/mini';

// El identificador que el celular se inventa la primera vez y guarda: elige qué ofrecer, no prueba
// nada.
const deviceId = z.string().check(z.minLength(1), z.maxLength(64));
// Lo que devuelve el navegador al pedir o crear la huella; lo verifica el servidor.
const webAuthnResponse = z.record(z.string(), z.unknown());

export const startBody = z.object({ deviceId });
export const startResponse = z.object({
  // Si el dispositivo tiene una huella habilitada, lo que hace falta para pedirla enseguida (R2.1).
  passkey: z.nullable(z.object({ options: z.record(z.string(), z.unknown()) })),
});

export const googleNonceResponse = z.object({ nonce: z.string(), clientId: z.string() });

// El pase que da el botón de Google.
const credential = z.string().check(z.minLength(1), z.maxLength(8192));

export const googleBody = z.object({ credential, deviceId });
export const googleResponse = z.object({ offerPasskey: z.boolean() });

export const passkeyBody = z.object({ deviceId, response: webAuthnResponse });
export const signedInResponse = z.object({ ok: z.literal(true) });

export const registerOptionsBody = z.object({
  deviceId,
  deviceName: z.string().check(z.trim(), z.minLength(1), z.maxLength(60)),
});
export const registerOptionsResponse = z.record(z.string(), z.unknown());
export const trustDeviceBody = z.object({ deviceId, response: webAuthnResponse });

// Un celular con la huella (R4.1): la fecha en que se habilitó y cuándo se usó por última vez, en la
// hora de Argentina.
export const trustedDevice = z.object({
  id: z.string(),
  deviceName: z.string(),
  createdAt: z.string(),
  lastUsedAt: z.object({ date: z.string(), time: z.string() }),
  isThisDevice: z.boolean(),
});
export type TrustedDevice = z.infer<typeof trustedDevice>;
export const trustedDevicesResponse = z.object({
  today: z.string(),
  // Si este dispositivo puede habilitar la huella: no la tiene y se entró con Google en él (R2.3).
  canTrustThisDevice: z.boolean(),
  trustedDevices: z.array(trustedDevice),
});
export type TrustedDevicesResponse = z.infer<typeof trustedDevicesResponse>;
export const removeTrustedDeviceResponse = z.object({ undoUntil: z.string() });

// Confirmar que es Carlos al guardar un servicio (R3.5; ADR-018): las opciones de la huella del
// dispositivo de la sesión, o nada si no tiene, y la prueba que va en el pedido que guarda.
export const confirmOptionsBody = startBody;
export const confirmOptionsResponse = startResponse;
export const confirmationProof = z.union([
  z.object({ passkey: webAuthnResponse }),
  z.object({ google: credential }),
]);
export type ConfirmationProof = z.infer<typeof confirmationProof>;

// Los rechazos que la aplicación convierte en texto: otra cuenta de Google (R1.2), un pase o una
// huella que no sirven, y la sesión que ya no está.
export type SignInErrorCode = 'not-allowed' | 'google-failed' | 'passkey-failed' | 'session-closed';
