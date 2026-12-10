// Escuchar un buzón por IMAP IDLE (ADR-013 de Super Tickets): una conexión abierta hacia afuera, sin
// sondear; al conectar procesa lo que haya llegado mientras tanto y después cada mail que avisa el
// servidor. Antes de bajar un mail mira su tamaño: uno de más del tope se tira sin bajarlo. Cada mail,
// tomado o no, va a la Papelera (buscada por su marca `\Trash`, porque Gmail le cambia el nombre
// según el idioma), salvo que quien lo procesa falle: queda para la próxima vuelta. Si la conexión se
// corta, vuelve a conectar con una espera que crece.

// Lo que se usa de ImapFlow (imapflow), para poder probarlo con un doble.
export type ImapClient = {
  mailbox: { exists: number } | false;
  connect(): Promise<void>;
  list(): Promise<{ path: string; specialUse?: string | undefined }[]>;
  mailboxOpen(path: string): Promise<unknown>;
  fetchAll(
    range: string,
    query: { uid: true; size: true; envelope: true },
  ): Promise<{ uid: number; size?: number | undefined; envelope?: Envelope | undefined }[]>;
  fetchOne(
    uid: string,
    query: { source: true },
    options: { uid: true },
  ): Promise<{ source?: Buffer | undefined } | false>;
  messageMove(uid: string, destination: string, options: { uid: true }): Promise<unknown>;
  on(event: 'exists' | 'close' | 'error', listener: (...args: unknown[]) => void): unknown;
  logout(): Promise<void>;
};
type Envelope = { from?: { address?: string | undefined }[] | undefined };

export type ListenOptions = {
  // Una conexión nueva cada vez (ImapFlow no se reusa después de cerrarse).
  connect: () => ImapClient;
  maxBytes: number;
  onMail(raw: Uint8Array): Promise<void>;
  // Uno que se tiró sin bajarlo, por grande.
  onTooLarge(mail: { from: string | null; size: number }): void;
  onError(error: unknown): void;
  // La espera entre intentos de conectar: empieza en `firstMs` y se duplica hasta `maxMs`.
  retry: { firstMs: number; maxMs: number };
  // Se corta al parar.
  wait?: (ms: number, signal: AbortSignal) => Promise<void>;
};

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });

// Lo que hay en la bandeja, de a uno.
async function drain(client: ImapClient, trash: string, options: ListenOptions) {
  if (client.mailbox === false || client.mailbox.exists === 0) return;
  const messages = await client.fetchAll('1:*', { uid: true, size: true, envelope: true });
  for (const message of messages) {
    const uid = String(message.uid);
    const size = message.size ?? 0;
    if (size > options.maxBytes) {
      options.onTooLarge({ from: message.envelope?.from?.[0]?.address ?? null, size });
    } else if (!(await processed(client, uid, options))) continue;
    await client.messageMove(uid, trash, { uid: true });
  }
}

// Baja el mail y se lo da a quien lo procesa; si falla, queda en la bandeja.
async function processed(client: ImapClient, uid: string, options: ListenOptions) {
  const fetched = await client.fetchOne(uid, { source: true }, { uid: true });
  try {
    await options.onMail(new Uint8Array(fetched ? (fetched.source ?? []) : []));
    return true;
  } catch (error) {
    options.onError(error);
    return false;
  }
}

// Una conexión, hasta que se cierra.
async function session(client: ImapClient, options: ListenOptions, connected: () => void) {
  const closed = new Promise((resolve) => client.on('close', resolve));
  client.on('error', options.onError);
  await client.connect();
  const trash = (await client.list()).find((box) => box.specialUse === '\\Trash')?.path;
  if (trash === undefined) throw new Error('El buzón no tiene Papelera');
  await client.mailboxOpen('INBOX');
  connected();
  let turn = Promise.resolve();
  const next = () => {
    turn = turn.then(() => drain(client, trash, options)).catch(options.onError);
  };
  client.on('exists', next);
  next();
  await closed;
  await turn;
}

export function listenMailbox(options: ListenOptions) {
  const wait = options.wait ?? sleep;
  const stopping = new AbortController();
  let stopped = false;
  let client: ImapClient | undefined;
  async function run() {
    let delay = options.retry.firstMs;
    while (!stopped) {
      client = options.connect();
      await session(client, options, () => {
        delay = options.retry.firstMs;
      }).catch(options.onError);
      if (stopped) return;
      await wait(delay, stopping.signal);
      delay = Math.min(delay * 2, options.retry.maxMs);
    }
  }
  const done = run();
  return {
    // Corta la conexión y no vuelve a conectar.
    async stop() {
      stopped = true;
      stopping.abort();
      await client?.logout().catch(() => undefined);
      await done;
    },
  };
}
