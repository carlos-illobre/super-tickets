// La configuración del .env: la valida al arrancar y frena si falta algo, así un error de
// configuración se ve antes de atender el primer pedido. Sin valores por omisión: lo que cambia entre
// ambientes tiene que estar escrito (constitución, VI). Cada variable se suma cuando la usa una tarea.
import * as z from 'zod/mini';

const text = z.string().check(z.minLength(1));

const configSchema = z.object({
  // El commit que corre: lo dice la salud y lo usa el despliegue.
  VERSION: text,
  PORT: z.coerce.number().check(z.int(), z.positive()),
  // Con https y sin barra final: los cambios tienen que venir de este origen.
  PUBLIC_ORIGIN: z.url().check(z.refine((url) => !url.endsWith('/'))),
  DATABASE_URL: text,
  // La dirección del Caddy de Super Tickets, el único al que se le cree la dirección real.
  TRUSTED_PROXY: text,
  // La carpeta de la auditoría, un archivo SQLite por año (ADR-012).
  AUDIT_PATH: text,
  // El cliente OAuth de Google: el destinatario de su pase. Es público, pero cambia con la cuenta.
  GOOGLE_CLIENT_ID: text,
  // La única cuenta de Google que entra (01 · R1.1).
  OWNER_GOOGLE_EMAIL: z.email(),
  // La carpeta de las fotos de los tickets en curso (el almacén de archivos) y el contenedor que las
  // abre (ADR-011).
  FILES_PATH: text,
  IMAGES_URL: z.url(),
  // La clave de la API de Anthropic (ADR-010). Puede faltar: sin ella el servidor arranca y cada
  // lectura falla con «Falta configurar la clave de la IA en el servidor» (02 · R7.3).
  ANTHROPIC_API_KEY: z.optional(z.string()),
  // El modelo que lee los tickets (ADR-010); uno sin precio conocido no arranca.
  RECEIPT_READER_MODEL: text,
  // Los tickets por mail (ADR-013): el buzón (servidor IMAP, usuario y clave de aplicación), la
  // dirección a la que Carlos reenvía y la suya. Van todas o ninguna: sin ellas el servidor arranca
  // sin buzón y Configuración no muestra dirección.
  MAILBOX_HOST: z.optional(z.string()),
  MAILBOX_USER: z.optional(z.string()),
  MAILBOX_PASSWORD: z.optional(z.string()),
  RECEIPTS_ADDRESS: z.optional(z.string()),
  OWNER_MAIL_ADDRESS: z.optional(z.string()),
});

const mailboxNames = [
  'MAILBOX_HOST',
  'MAILBOX_USER',
  'MAILBOX_PASSWORD',
  'RECEIPTS_ADDRESS',
  'OWNER_MAIL_ADDRESS',
] as const;
const addressNames = ['RECEIPTS_ADDRESS', 'OWNER_MAIL_ADDRESS'] as const;

export type Config = z.infer<typeof configSchema>;

export class ConfigError extends Error {}

// Lee la configuración o falla diciendo qué variables faltan o están mal, nunca sus valores.
export function readConfig(env: Record<string, string | undefined>): Config {
  const result = configSchema.safeParse(env);
  const wrong = result.success
    ? mailboxProblems(result.data)
    : result.error.issues.map((issue) => issue.path.join('.'));
  if (result.success && wrong.length === 0) return result.data;
  throw new ConfigError(
    `Faltan o están mal estas variables del .env: ${[...new Set(wrong)].join(', ')}`,
  );
}

// Las del buzón: si hay alguna, las que faltan; y las direcciones, que sean direcciones.
function mailboxProblems(config: Config): string[] {
  const given = mailboxNames.filter((name) => (config[name] ?? '') !== '');
  if (given.length === 0) return [];
  const missing = mailboxNames.filter((name) => !given.includes(name));
  const email = z.email();
  const bad = addressNames.filter(
    (name) => given.includes(name) && !email.safeParse(config[name]).success,
  );
  return [...missing, ...bad];
}

// El buzón de los tickets, si está configurado.
export type MailboxConfig = {
  host: string;
  user: string;
  password: string;
  receiptsAddress: string;
  ownerAddress: string;
};

export function mailboxOf(config: Config): MailboxConfig | null {
  if ((config.MAILBOX_HOST ?? '') === '') return null;
  return {
    host: config.MAILBOX_HOST as string,
    user: config.MAILBOX_USER as string,
    password: config.MAILBOX_PASSWORD as string,
    receiptsAddress: config.RECEIPTS_ADDRESS as string,
    ownerAddress: config.OWNER_MAIL_ADDRESS as string,
  };
}
