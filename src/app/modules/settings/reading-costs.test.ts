// Lo que cuesta leer tickets (08 · R3; pantalla 2): el gasto del mes en Configuración y, en su
// pantalla, cada lectura con su costo y cómo terminó, mes por mes.
import { act, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diarcoPurchase } from '../../testing/purchases.ts';
import type { Routes } from '../../testing/server.ts';
import {
  openSettings as openSettingsWith,
  settingsAnswer,
  settingsPath,
} from '../../testing/settings.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { purchaseKit } from '../../views/standard/purchases/purchase-kit.ts';
import { settingsKit } from '../../views/standard/settings/settings-kit.ts';

const path = '/api/settings/reading-costs';

const reading = (n: number, change: Record<string, unknown> = {}) => ({
  id: `lectura-${n}`,
  startedAt: `2026-12-${String(13 - n).padStart(2, '0')}T15:00:00.000Z`,
  reader: 'ai',
  imageCount: 2,
  durationMs: 6100,
  costMicroUsd: 13_272,
  ending: 'pending-review',
  purchaseId: null,
  purchase: null,
  ...change,
});
const december = Array.from({ length: 12 }, (_, index) =>
  reading(index + 1, index === 0 ? { costMicroUsd: 4000, imageCount: 1, durationMs: 4400 } : {}),
);
const costs = (readings: unknown[], months = [{ month: '2026-12', totalMicroUsd: 149_992 }]) => ({
  months,
  readings,
});

// Configuración con el gasto del mes en curso (lo trae con todo lo demás) y las lecturas de cada
// mes en su pantalla.
async function openSettings(routes: Routes, month = { count: 12, microUsd: 149_992 }) {
  const server = await openSettingsWith({
    [`GET ${settingsPath}`]: [
      200,
      settingsAnswer({
        readingCountThisMonth: month.count,
        readingCostThisMonthMicroUsd: month.microUsd,
      }),
    ],
    ...routes,
  });
  await settingsKit.waitForCosts();
  return server;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-08T15:00:00Z'));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('lo que cuesta leer tickets', () => {
  it('settings-E05: «Diciembre: US$ 0,15» y las 12 lecturas, cada una con su costo', async () => {
    await openSettings({ [`GET ${path}?month=2026-12`]: [200, costs(december)] });
    expect(settingsKit.costsSummary()).toBe('Diciembre12 lecturas con la IAUS$ 0,15');
    await settingsKit.openCosts();
    await waitFor(() => expect(frameKit.screen()).toBe('Lo que cuesta leer tickets'));
    expect(frameKit.tabs()[4]).toEqual({ name: 'Más', current: true });
    await waitFor(() => expect(settingsKit.readings()).toHaveLength(12));
    expect(settingsKit.month()).toBe('Diciembre 2026US$ 0,15 · 12 lecturas');
    expect(settingsKit.readings()[0]).toEqual([
      'Para revisar',
      '12/12 12:00 · IA · 1 imagen · 4 s',
      'US$ 0,004',
    ]);
    expect(settingsKit.readings()[1]?.[1]).toBe('11/12 12:00 · IA · 2 imágenes · 6 s');
    expect(settingsKit.canGo('Mes siguiente')).toBe(false);
    expect(settingsKit.canGo('Mes anterior')).toBe(false);
  });

  it('settings-E06: una lectura que falló y el lector cobró aparece con su costo y «No se pudo leer»', async () => {
    const endings = ['failed', 'discarded', 'purchase-deleted', 'saved'].map((ending, index) =>
      reading(index + 1, { ending, costMicroUsd: 3100 }),
    );
    await openSettings({ [`GET ${path}?month=2026-12`]: [200, costs(endings)] });
    await settingsKit.openCosts();
    await waitFor(() => expect(settingsKit.readings()).toHaveLength(4));
    expect(settingsKit.readings().map(([title, , cost]) => `${title} ${cost}`)).toEqual([
      'No se pudo leer US$ 0,003',
      'Descartado US$ 0,003',
      'Compra borrada US$ 0,003',
      'Compra guardada US$ 0,003',
    ]);
  });

  it('settings-E07: una lectura que guardó la compra de Diarco dice su comercio y su total, y al tocarla la abre', async () => {
    const saved = reading(1, {
      ending: 'saved',
      purchaseId: 'p1',
      purchase: { storeName: 'Diarco Barrio', totalCents: 7_708_215 },
    });
    // Sin la compra (no debería pasar), dice solo cómo terminó y no se abre.
    const lost = reading(2, { ending: 'saved', purchaseId: 'p2' });
    await openSettings({
      [`GET ${path}?month=2026-12`]: [200, costs([saved, lost])],
      'GET /api/purchases/p1': [200, diarcoPurchase()],
    });
    await settingsKit.openCosts();
    await waitFor(() => expect(settingsKit.readings()).toHaveLength(2));
    expect(settingsKit.readings().map(([title]) => title)).toEqual([
      'Diarco Barrio · $ 77.082,15',
      'Compra guardada',
    ]);
    expect(settingsKit.canOpenReading('Compra guardada')).toBe(false);
    await settingsKit.openReading('Diarco Barrio · $ 77.082,15');
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Más');
  });

  it('los meses anteriores, con «anterior» y «siguiente»; un mes sin lecturas lo dice', async () => {
    const months = [
      { month: '2026-10', totalMicroUsd: 1000 },
      { month: '2026-12', totalMicroUsd: 149_992 },
    ];
    const server = await openSettings({
      [`GET ${path}?month=2026-12`]: [200, costs(december, months)],
      [`GET ${path}?month=2026-11`]: [200, costs([], months)],
      [`GET ${path}?month=2026-10`]: [
        200,
        costs([reading(1, { startedAt: '2026-10-15T15:00:00.000Z', costMicroUsd: 1000 })], months),
      ],
    });
    await settingsKit.openCosts();
    await waitFor(() => expect(settingsKit.canGo('Mes anterior')).toBe(true));
    await settingsKit.previousMonth();
    await waitFor(() =>
      expect(settingsKit.empty()).toBe('Todavía no se leyó ningún ticket este mes'),
    );
    expect(settingsKit.month()).toBe('Noviembre 2026US$ 0,00 · 0 lecturas');
    await settingsKit.previousMonth();
    await waitFor(() => expect(settingsKit.month()).toBe('Octubre 2026US$ 0,00 · 1 lectura'));
    expect(settingsKit.canGo('Mes anterior')).toBe(false);
    await settingsKit.nextMonth();
    await settingsKit.nextMonth();
    await waitFor(() => expect(settingsKit.readings()).toHaveLength(12));
    expect(server.asked()).toContain(`GET ${path}?month=2026-11`);
  });

  it('sin lecturas en el mes, Configuración lo dice', async () => {
    await openSettings({}, { count: 0, microUsd: 0 });
    expect(settingsKit.costsSummary()).toBe('DiciembreTodavía no se leyó ningún ticketUS$ 0,00');
  });

  it('si no se puede traer, lo dice y deja reintentar', async () => {
    const server = await openSettings({ [`GET ${path}?month=2026-12`]: [500, { error: 'x' }] });
    await settingsKit.openCosts();
    await waitFor(() => expect(settingsKit.costsFailed()).toBe(true));
    server.set(`GET ${path}?month=2026-12`, [200, costs(december)]);
    await settingsKit.retryCosts();
    await waitFor(() => expect(settingsKit.readings()).toHaveLength(12));
  });

  it('con una sola lectura, «1 lectura con la IA»; un mes que no se pudo traer deja reintentar', async () => {
    const months = [{ month: '2026-11', totalMicroUsd: 0 }];
    const server = await openSettings(
      {
        [`GET ${path}?month=2026-12`]: [200, costs([reading(1)], months)],
        [`GET ${path}?month=2026-11`]: [500, { error: 'x' }],
      },
      { count: 1, microUsd: 13_272 },
    );
    expect(settingsKit.costsSummary()).toBe('Diciembre1 lectura con la IAUS$ 0,01');
    await settingsKit.openCosts();
    await waitFor(() => expect(settingsKit.canGo('Mes anterior')).toBe(true));
    await settingsKit.previousMonth();
    await waitFor(() => expect(settingsKit.costsFailed()).toBe(true));
    server.set(`GET ${path}?month=2026-11`, [200, costs([], months)]);
    await settingsKit.retryCosts();
    await waitFor(() =>
      expect(settingsKit.empty()).toBe('Todavía no se leyó ningún ticket este mes'),
    );
  });

  it('abierta sin conexión, trae las lecturas cuando vuelve', async () => {
    const server = await openSettings({ [`GET ${path}?month=2026-12`]: [200, costs(december)] });
    act(() => server.goOffline());
    await settingsKit.openCosts();
    await waitFor(() => expect(frameKit.screen()).toBe('Lo que cuesta leer tickets'));
    expect(server.asked()).not.toContain(`GET ${path}?month=2026-12`);
    act(() => server.goOnline());
    await waitFor(() => expect(settingsKit.readings()).toHaveLength(12));
  });
});
