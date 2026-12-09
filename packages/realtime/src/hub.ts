// La central de los canales del servidor: los temas declarados (cada uno con la forma de lo que
// manda), los canales abiertos y a quién entregarle lo que publica un módulo. Todo en memoria.
import { randomBytes } from 'node:crypto';
import { type Channel, type ClosedReason, createChannel, type Sink } from './channel.ts';

// La forma de lo que manda un tema: un esquema con `safeParse` (zod u otro).
export type EventShape = { safeParse(data: unknown): { success: boolean; data?: unknown } };

export type HubOptions = {
  // Cuánto puede quedar sin escribir en un canal antes de cerrarlo.
  maxPendingBytes: number;
};

export function createHub({ maxPendingBytes }: HubOptions) {
  const topics = new Map<string, EventShape>();
  const channels = new Map<string, Channel>();
  return {
    channels,
    // Declarar un tema y la forma de lo que manda.
    topic(name: string, shape: EventShape): void {
      if (topics.has(name)) throw new Error(`El tema «${name}» ya está declarado`);
      topics.set(name, shape);
    },
    isTopic: (name: string) => topics.has(name),
    open(owner: string, asked: ReadonlySet<string>, sink: Sink): Channel {
      const channel = createChannel(
        randomBytes(16).toString('base64url'),
        owner,
        asked,
        sink,
        maxPendingBytes,
      );
      channels.set(channel.id, channel);
      channel.onClose(() => channels.delete(channel.id));
      return channel;
    },
    // Entrega a quienes escuchan ese tema; devuelve a cuántos. Lo que no tiene la forma del tema es
    // un error de programación: no llega a ninguna pestaña.
    publish(name: string, data: unknown): number {
      const shape = topics.get(name);
      if (!shape) throw new Error(`El tema «${name}» no está declarado`);
      const parsed = shape.safeParse(data);
      if (!parsed.success) throw new Error(`El tema «${name}» mandó algo sin su forma`);
      const listeners = [...channels.values()].filter((channel) => channel.topics.has(name));
      for (const channel of listeners) channel.send(name, parsed.data);
      return listeners.length;
    },
    beat(): void {
      for (const channel of [...channels.values()]) channel.beat();
    },
    // Cierra los canales de un dueño (su sesión terminó) o, sin dueño, todos (el apagado).
    close(reason: ClosedReason, owner?: string): void {
      for (const channel of [...channels.values()])
        if (owner === undefined || channel.owner === owner) channel.close(reason);
    },
  };
}

export type Hub = ReturnType<typeof createHub>;
