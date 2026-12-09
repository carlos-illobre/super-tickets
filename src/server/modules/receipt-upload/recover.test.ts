// Al arrancar el servidor (diseño de receipt-upload, «El camino de un ticket», 6; 00 · R1.5).
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { testServer } from '../../testing/server.ts';
import type { ReceiptReading } from '../receipt-reader/index.ts';
import { createUploadContext } from './context.ts';
import { createReadQueue } from './queue.ts';
import type { DB } from './tables.generated.ts';

const ids = {
  again: '0190a0b0-0000-7000-8000-000000000001',
  tired: '0190a0b0-0000-7000-8000-000000000002',
  sending: '0190a0b0-0000-7000-8000-000000000003',
};

describe('al arrancar', () => {
  it('vuelve a leer lo que quedó leyéndose, salvo lo que ya se mandó 3 veces; lo que se mandaba ya no se manda; borra las fotos sueltas', async () => {
    const server = await testServer();
    const db = server.platform.db as Kysely<DB>;
    const at = server.clock.now();
    const row = (id: string, state: 'reading' | 'sending', attempts: number) => ({
      id,
      source: 'camera' as const,
      state,
      read_attempts: attempts,
      part_count: 1,
      last_part_at: at,
      created_at: at,
    });
    await db
      .insertInto('receipt_upload.pending_receipts')
      .values([
        row(ids.again, 'reading', 1),
        row(ids.tired, 'reading', 3),
        row(ids.sending, 'sending', 0),
      ])
      .execute();
    const kept = await server.files.save(new Uint8Array([1]));
    const loose = await server.files.save(new Uint8Array([2]));
    await db
      .insertInto('receipt_upload.receipt_parts')
      .values({
        pending_receipt_id: ids.again,
        position: 1,
        kind: 'image',
        file_hash: kept,
        byte_count: 1,
      })
      .execute();
    const read = vi.fn<ReceiptReading['read']>(async () => ({
      ok: false,
      failure: { kind: 'timeout' },
      partial: null,
      readingId: '0190a0b0-0000-7000-8000-00000000000a',
    }));
    // Sin lecturas que cierren, no se guarda nada: no hacen falta compras ni ajustes.
    const ctx = createUploadContext(
      server.platform,
      { read, setEnding: vi.fn() },
      {
        purchases: {} as never,
        settings: { balanceToleranceCents: () => 0 } as never,
        stores: {} as never,
      },
    );
    await ctx.recover();
    await vi.waitFor(() => expect(read).toHaveBeenCalledOnce());
    await vi.waitFor(async () => {
      const states = await db
        .selectFrom('receipt_upload.pending_receipts')
        .select(['id', 'state', 'failure', 'read_attempts'])
        .orderBy('id')
        .execute();
      expect(states).toEqual([
        { id: ids.again, state: 'failed', failure: { kind: 'timeout' }, read_attempts: 2 },
        { id: ids.tired, state: 'failed', failure: { kind: 'unavailable' }, read_attempts: 3 },
        { id: ids.sending, state: 'send-failed', failure: null, read_attempts: 0 },
      ]);
    });
    expect(await server.files.read(kept)).toBeDefined();
    expect(await server.files.read(loose)).toBeUndefined();
    await server.close();
  });
});

describe('la cola de lecturas', () => {
  it('lee hasta 2 a la vez; la siguiente espera su turno', async () => {
    const running = new Set<string>();
    let most = 0;
    const done: Record<string, PromiseWithResolvers<void>> = {};
    const tasks = {
      run(task: () => Promise<unknown>) {
        void task();
        return true;
      },
    };
    const queue = createReadQueue(tasks as never, 2, async (id) => {
      running.add(id);
      most = Math.max(most, running.size);
      done[id] = Promise.withResolvers<void>();
      await done[id].promise;
      running.delete(id);
    });
    for (const id of ['a', 'b', 'c']) queue.add(id);
    expect([...running]).toEqual(['a', 'b']);
    done.b?.resolve();
    await vi.waitFor(() => expect([...running]).toEqual(['a', 'c']));
    done.a?.resolve();
    done.c?.resolve();
    await vi.waitFor(() => expect(running.size).toBe(0));
    expect(most).toBe(2);
  });

  it('apagándose no empieza ninguna', () => {
    const job = vi.fn(async () => undefined);
    const queue = createReadQueue({ run: () => false } as never, 2, job);
    queue.add('a');
    queue.add('b');
    expect(job).not.toHaveBeenCalled();
  });
});
