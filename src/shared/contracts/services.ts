// La forma de lo que entra y sale por /api/settings/services (08 · R7; ADR-018): cómo se ve cada
// servicio (nunca las claves, solo cómo terminan), lo que se prueba y lo que se guarda con la
// prueba de que es Carlos. Lo validan el servidor al recibir y la aplicación antes de mandar.
import * as z from 'zod/mini';
import { confirmationProof } from './sign-in.ts';

// De dónde sale cada dato (R7.3): guardado en la aplicación, del servidor o de ningún lado.
export const serviceSource = z.enum(['app', 'server', 'none']);
export type ServiceSource = z.infer<typeof serviceSource>;

const field = z.object({ value: z.nullable(z.string()), source: serviceSource });
// Una clave nunca vuelve: sus últimos cuatro caracteres, si es lo bastante larga (R7.2).
const secret = z.object({ last4: z.nullable(z.string()), source: serviceSource });

export const mailFieldNames = [
  'host',
  'user',
  'password',
  'receiptsAddress',
  'ownerAddress',
] as const;
export type MailFieldName = (typeof mailFieldNames)[number];

export const servicesView = z.object({
  // Si el servidor tiene la clave maestra para guardar (R7.10).
  canSave: z.boolean(),
  // Los modelos con precio conocido (R7.1).
  models: z.array(z.string()),
  ai: z.object({ apiKey: secret, model: field }),
  mail: z.object({
    host: field,
    user: field,
    password: secret,
    receiptsAddress: field,
    ownerAddress: field,
    // Los datos que faltan: con alguno, la casilla queda apagada (R7.7).
    missing: z.array(z.enum(mailFieldNames)),
  }),
});
export type ServicesView = z.infer<typeof servicesView>;

// Lo que se escribe (R7.9): las claves hasta 200 caracteres; el servidor, un nombre con un punto que
// termina en letras (no una dirección IP ni un nombre de la red interna); las direcciones, de mail.
export const maxSecretLength = 200;
const secretText = z.string().check(z.trim(), z.minLength(1), z.maxLength(maxSecretLength));
export const model = z.string().check(z.minLength(1), z.maxLength(100));
export const mailHost = z
  .string()
  .check(z.trim(), z.toLowerCase(), z.maxLength(253), z.regex(/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/));
export const mailUser = z.string().check(z.trim(), z.minLength(1), z.maxLength(254));
export const mailAddress = z.string().check(z.trim(), z.maxLength(254), z.email());

// Probar (R7.4): sin la clave, la que vale.
export const aiTestBody = z.object({ apiKey: z.optional(secretText), model });
export const mailTestBody = z.object({
  host: mailHost,
  user: mailUser,
  password: z.optional(secretText),
});
export const aiProblem = z.enum(['rejected-key', 'unknown-model', 'unreachable']);
export const mailProblem = z.enum(['rejected', 'unreachable']);
export const aiTestResponse = z.union([
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), problem: aiProblem }),
]);
export const mailTestResponse = z.union([
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), problem: mailProblem }),
]);
export type AiProblem = z.infer<typeof aiProblem>;
export type AiTestResult = z.infer<typeof aiTestResponse>;
export type MailTestResult = z.infer<typeof mailTestResponse>;
export type MailProblem = z.infer<typeof mailProblem>;

// Guardar (R7.5, R7.6): la clave sin mandar queda la que está; `null` borra la guardada (E19).
const secretChange = z.optional(z.nullable(secretText));
export const aiSaveBody = z.object({ apiKey: secretChange, model, proof: confirmationProof });
export const mailSaveBody = z.object({
  host: mailHost,
  user: mailUser,
  password: secretChange,
  receiptsAddress: mailAddress,
  ownerAddress: mailAddress,
  proof: confirmationProof,
});
export const serviceSaved = z.object({ ok: z.literal(true) });

// Los rechazos que la aplicación convierte en texto.
export type ServiceErrorCode = 'confirmation-failed' | 'no-master-key' | 'password-required';
