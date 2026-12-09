import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudit, inMemoryAudit } from './index.ts';

const timeZone = 'America/Argentina/Buenos_Aires';

afterEach(() => vi.useRealTimers());

describe('la auditoría', () => {
  it('guarda cada evento con su hora, en orden, y lo lee por año', () => {
    let at = new Date('2026-12-08T15:00:00Z');
    const audit = createAudit({ path: inMemoryAudit, now: () => at, timeZone });
    audit.record({ type: 'sign-in', data: { method: 'google' } });
    at = new Date('2026-12-08T15:01:00Z');
    audit.record({ type: 'sign-out' });
    expect(audit.read(2026)).toEqual([
      { at: new Date('2026-12-08T15:00:00Z'), type: 'sign-in', data: { method: 'google' } },
      { at: new Date('2026-12-08T15:01:00Z'), type: 'sign-out', data: {} },
    ]);
    audit.close();
  });

  it('cuenta el año en la zona horaria dada y escribe un archivo por año', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'audit-')), 'audit');
    let at = new Date('2027-01-01T02:00:00Z');
    const audit = createAudit({ path, now: () => at, timeZone });
    audit.record({ type: 'old' });
    at = new Date('2027-01-01T04:00:00Z');
    audit.record({ type: 'new' });
    audit.close();
    expect(readdirSync(path).sort()).toEqual(['2026.sqlite', '2027.sqlite']);
    const again = createAudit({ path, now: () => at, timeZone });
    expect(again.read(2026).map((event) => event.type)).toEqual(['old']);
    expect(again.read(2027).map((event) => event.type)).toEqual(['new']);
    again.close();
  });

  it('escribe la tanda al llenarse o al pasar el tiempo, no en cada evento', () => {
    vi.useFakeTimers();
    const audit = createAudit({
      path: inMemoryAudit,
      now: () => new Date('2026-12-08T15:00:00Z'),
      timeZone,
      batchSize: 2,
      flushEveryMs: 500,
    });
    audit.record({ type: 'a' });
    audit.record({ type: 'b' });
    audit.record({ type: 'c' });
    vi.advanceTimersByTime(500);
    expect(audit.read(2026).map((event) => event.type)).toEqual(['a', 'b', 'c']);
    audit.close();
  });
});
