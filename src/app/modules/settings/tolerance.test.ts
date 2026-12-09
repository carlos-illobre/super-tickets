// La tolerancia en Configuración (08 · R2.1; maqueta 3, `tolerance`): el monto en pesos enteros, la
// hoja para cambiarlo, el rango y «Deshacer».
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSettings, settingsAnswer, settingsPath } from '../../testing/settings.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { nameSheetKit } from '../../views/standard/app/name-sheet-kit.ts';
import { settingsKit } from '../../views/standard/settings/settings-kit.ts';

const put = 'PUT /api/settings/tolerance';
const settings = `GET ${settingsPath}`;
const changed = (cents: number, version: number) =>
  [200, settingsAnswer({ balanceToleranceCents: cents, toleranceVersion: version })] as [
    number,
    unknown,
  ];

async function openTolerance(routes = {}) {
  const server = await openSettings(routes);
  await waitFor(() => expect(settingsKit.tolerance()).toBe('$ 100'));
  return server;
}

const sent = (server: Awaited<ReturnType<typeof openSettings>>) =>
  server.calls.filter(({ route }) => route === put).map(({ body }) => body);

describe('la tolerancia', () => {
  it('settings-E03: se ve «$ 100»; se cambia a $ 200 y avisa con «Deshacer», que la vuelve', async () => {
    const server = await openTolerance({
      [put]: (body: unknown) => {
        const cents = (body as { balanceToleranceCents: number }).balanceToleranceCents;
        server.set(settings, changed(cents, cents === 20_000 ? 2 : 3));
        return [
          200,
          { balanceToleranceCents: cents, undo: { balanceToleranceCents: 10_000, version: 2 } },
        ];
      },
    });
    expect(frameKit.screen()).toBe('Configuración');
    await settingsKit.editTolerance();
    expect(settingsKit.toleranceNote()).toBe(
      'Cuánto puede no cerrar un ticket y darse igual por bueno. Vale también para las compras ya guardadas.',
    );
    await nameSheetKit.typeName('200');
    await nameSheetKit.done();
    await waitFor(() => expect(frameKit.notice()).toBe('Tolerancia: $ 200'));
    expect(settingsKit.tolerance()).toBe('$ 200');
    await frameKit.undo();
    await waitFor(() => expect(settingsKit.tolerance()).toBe('$ 100'));
    expect(sent(server)).toEqual([
      { balanceToleranceCents: 20_000, version: 1 },
      { balanceToleranceCents: 10_000, version: 2 },
    ]);
  });

  it('settings-E04: $ 150.000 no se guarda y dice el rango; con centavos o sin número, tampoco', async () => {
    const server = await openTolerance();
    await settingsKit.editTolerance();
    for (const typed of ['150.000', '12,50', 'cien', '-5']) {
      await nameSheetKit.typeName(typed);
      await nameSheetKit.done();
      expect(nameSheetKit.sheetError()).toBe('La tolerancia va de $ 0 a $ 100.000');
    }
    // Con punto de miles, el tope justo vale.
    server.set(put, [
      200,
      { balanceToleranceCents: 10_000_000, undo: { balanceToleranceCents: 10_000, version: 2 } },
    ]);
    await nameSheetKit.typeName('100.000');
    await nameSheetKit.done();
    await waitFor(() => expect(frameKit.notice()).toBe('Tolerancia: $ 100.000'));
    expect(sent(server)).toEqual([{ balanceToleranceCents: 10_000_000, version: 1 }]);
  });

  it('el mismo monto o tocar afuera no manda nada', async () => {
    const server = await openTolerance();
    await settingsKit.editTolerance();
    await nameSheetKit.done();
    await settingsKit.editTolerance();
    await nameSheetKit.typeName('300');
    await nameSheetKit.closeSheet();
    expect(sent(server)).toEqual([]);
    expect(frameKit.notice()).toBeNull();
  });

  it('si otro celular la cambió antes, se ve como quedó; si no llegó, lo dice', async () => {
    const server = await openTolerance({ [put]: [409, { error: 'stale' }] });
    server.set(settings, changed(50_000, 2));
    await settingsKit.editTolerance();
    await nameSheetKit.typeName('200');
    await nameSheetKit.done();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('Cambió en otro celular: se ve como quedó.'),
    );
    expect(settingsKit.tolerance()).toBe('$ 500');
    server.set(put, [500, { error: 'internal' }]);
    await settingsKit.editTolerance();
    await nameSheetKit.typeName('200');
    await nameSheetKit.done();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo cambiar la tolerancia. Revisá la conexión.'),
    );
  });

  it('sin conexión no se toca', async () => {
    const server = await openTolerance();
    expect(settingsKit.canEditTolerance()).toBe(true);
    act(() => server.goOffline());
    expect(settingsKit.canEditTolerance()).toBe(false);
  });
});
