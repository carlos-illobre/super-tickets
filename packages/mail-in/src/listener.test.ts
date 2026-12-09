import { describe, expect, it, vi } from 'vitest';
import { type ImapClient, type ListenOptions, listenMailbox } from './listener.ts';

type Message = { uid: number; size?: number; from?: string; source?: string | null | undefined };

// Un buzón IMAP de mentira: una bandeja, una papelera y los avisos de ImapFlow.
function fakeImap(
  inbox: Message[],
  { trash = '[Gmail]/Papelera' }: { trash?: string | null } = {},
) {
  const listeners = new Map<string, ((...args: unknown[]) => void)[]>();
  const emit = (event: string, ...args: unknown[]) => {
    for (const listener of listeners.get(event) ?? []) listener(...args);
  };
  const moved: { uid: string; to: string }[] = [];
  let connected = false;
  const client: ImapClient = {
    get mailbox() {
      return connected ? { exists: inbox.length } : false;
    },
    connect: vi.fn(async () => {
      connected = true;
    }),
    list: async () => [
      { path: 'INBOX', specialUse: '\\Inbox' },
      { path: 'Otra' },
      ...(trash ? [{ path: trash, specialUse: '\\Trash' }] : []),
    ],
    mailboxOpen: async () => ({}),
    fetchAll: async () =>
      inbox.map(({ uid, size, from }) => ({
        uid,
        size,
        envelope: from === undefined ? {} : { from: [{ address: from }] },
      })),
    fetchOne: async (uid) => {
      const found = inbox.find((message) => String(message.uid) === uid);
      if (found?.source === null) return false;
      return { source: found?.source === undefined ? undefined : Buffer.from(found.source) };
    },
    messageMove: async (uid, to) => {
      moved.push({ uid, to });
      inbox.splice(
        inbox.findIndex((message) => String(message.uid) === uid),
        1,
      );
    },
    on: (event, listener) => {
      listeners.set(event, [...(listeners.get(event) ?? []), listener]);
    },
    logout: vi.fn(async () => emit('close')),
  };
  return { client, moved, emit };
}

const until = (check: () => boolean) => vi.waitFor(() => expect(check()).toBe(true));

function options(connect: () => ImapClient, change: Partial<ListenOptions> = {}) {
  const mails: string[] = [];
  const tooLarge: unknown[] = [];
  const errors: unknown[] = [];
  const waits: number[] = [];
  const all: ListenOptions = {
    connect,
    maxBytes: 100,
    onMail: async (raw) => void mails.push(Buffer.from(raw).toString()),
    onTooLarge: (mail) => void tooLarge.push(mail),
    onError: (error) => void errors.push(error),
    retry: { firstMs: 1000, maxMs: 4000 },
    wait: (ms) => {
      waits.push(ms);
      return new Promise((resolve) => setTimeout(resolve, 1));
    },
    ...change,
  };
  return { all, mails, tooLarge, errors, waits };
}

describe('escuchar el buzón', () => {
  it('al conectar procesa lo que hay; uno grande se tira sin bajarlo; todo va a la Papelera', async () => {
    const imap = fakeImap([
      { uid: 1, size: 50, source: 'uno' },
      { uid: 2, size: 500, from: 'x@spam.com' },
      { uid: 3, size: 500 },
      { uid: 4, size: 10, source: null },
      { uid: 5, source: undefined },
    ]);
    const { all, mails, tooLarge } = options(() => imap.client);
    const listener = listenMailbox(all);
    await until(() => imap.moved.length === 5);
    expect(mails).toEqual(['uno', '', '']);
    expect(tooLarge).toEqual([
      { from: 'x@spam.com', size: 500 },
      { from: null, size: 500 },
    ]);
    expect(imap.moved.every((move) => move.to === '[Gmail]/Papelera')).toBe(true);
    await listener.stop();
  });

  it('cuando el servidor avisa que llegó uno, lo procesa; si quien lo procesa falla, queda', async () => {
    const inbox: Message[] = [];
    const imap = fakeImap(inbox);
    let fail = true;
    const { all, mails, errors } = options(() => imap.client, {
      onMail: async (raw) => {
        if (fail) throw new Error('la base no anda');
        mails.push(Buffer.from(raw).toString());
      },
    });
    const listener = listenMailbox(all);
    await until(() => (imap.client.connect as ReturnType<typeof vi.fn>).mock.calls.length === 1);
    await vi.waitFor(() => expect(imap.client.mailbox).not.toBe(false));
    inbox.push({ uid: 7, size: 10, source: 'siete' });
    imap.emit('exists');
    await until(() => errors.length === 1);
    expect(inbox).toHaveLength(1);
    fail = false;
    imap.emit('exists');
    await until(() => inbox.length === 0);
    expect(mails).toEqual(['siete']);
    await listener.stop();
  });

  it('si la conexión se corta vuelve a conectar, con una espera que crece y se reinicia al conectar', async () => {
    let attempt = 0;
    const imaps: ReturnType<typeof fakeImap>[] = [];
    const connect = () => {
      attempt += 1;
      const imap = fakeImap([]);
      if (attempt <= 3) imap.client.connect = async () => Promise.reject(new Error('sin red'));
      imaps.push(imap);
      return imap.client;
    };
    const { all, waits, errors } = options(connect);
    const listener = listenMailbox(all);
    await until(() => imaps.length === 4 && imaps[3]?.client.mailbox !== false);
    expect(waits).toEqual([1000, 2000, 4000]);
    imaps[3]?.emit('close');
    await until(() => imaps.length === 5);
    expect(waits).toEqual([1000, 2000, 4000, 1000]);
    expect(errors).toHaveLength(3);
    await listener.stop();
  });

  it('un buzón sin Papelera no se usa: es un error y se vuelve a intentar', async () => {
    const imap = fakeImap([{ uid: 1, size: 1, source: 'x' }], { trash: null });
    let calls = 0;
    const { all, errors } = options(() => {
      calls += 1;
      return imap.client;
    });
    const listener = listenMailbox(all);
    await until(() => calls > 1);
    await listener.stop();
    expect(String(errors[0])).toContain('Papelera');
  });

  it('parar corta la espera entre intentos', async () => {
    const imap = fakeImap([]);
    imap.client.connect = async () => Promise.reject(new Error('sin red'));
    const { all } = options(() => imap.client, { retry: { firstMs: 60_000, maxMs: 60_000 } });
    delete (all as Partial<ListenOptions>).wait;
    const listener = listenMailbox(all);
    await new Promise((resolve) => setTimeout(resolve, 10));
    const started = Date.now();
    await listener.stop();
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('la espera de verdad termina sola', async () => {
    const imap = fakeImap([]);
    let calls = 0;
    imap.client.connect = async () => {
      calls += 1;
      throw new Error('sin red');
    };
    const { all } = options(() => imap.client, { retry: { firstMs: 1, maxMs: 1 } });
    delete (all as Partial<ListenOptions>).wait;
    const listener = listenMailbox(all);
    await until(() => calls > 2);
    await listener.stop();
  });

  it('un error de la conexión, mientras está abierta, se avisa', async () => {
    const imap = fakeImap([]);
    const { all, errors } = options(() => imap.client);
    const listener = listenMailbox(all);
    await vi.waitFor(() => expect(imap.client.mailbox).not.toBe(false));
    imap.emit('error', new Error('se cortó'));
    expect(errors).toHaveLength(1);
    imap.client.logout = async () => Promise.reject(new Error('ya cerrada'));
    const stopping = listener.stop();
    imap.emit('close');
    await stopping;
  });
});
