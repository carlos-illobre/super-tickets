// Las tareas de cada minuto: corren al arrancar y después cada minuto; la que falla queda en la
// auditoría y no corta las demás.
import type { Audit, AuditEvent } from '@carlos-illobre/audit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createJobs } from './jobs.ts';

function recorder() {
  const events: AuditEvent[] = [];
  const audit = { record: (event: AuditEvent) => void events.push(event) } as unknown as Audit;
  return { audit, events };
}

describe('las tareas de cada minuto', () => {
  afterEach(() => vi.useRealTimers());

  it('la que falla queda en la auditoría y las demás corren igual', async () => {
    const { audit, events } = recorder();
    const jobs = createJobs(audit, 60_000);
    const ran: string[] = [];
    jobs.add('rota', () => Promise.reject(new Error('falla')));
    jobs.add('sana', async () => void ran.push('sana'));
    await jobs.run();
    expect(ran).toEqual(['sana']);
    expect(events).toEqual([{ type: 'job-failed', data: { name: 'rota' } }]);
  });

  it('corren al arrancar y cada minuto, hasta que se paran', async () => {
    vi.useFakeTimers();
    const jobs = createJobs(recorder().audit, 60_000);
    let runs = 0;
    jobs.add('cuenta', async () => {
      runs += 1;
    });
    jobs.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(runs).toBe(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(runs).toBe(2);
    jobs.stop();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(runs).toBe(2);
  });
});
