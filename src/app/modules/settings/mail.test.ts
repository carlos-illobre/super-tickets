// La dirección de los tickets por mail en Configuración (08 · R5.1; maqueta 3): con «Copiar» y la
// línea que explica que solo se aceptan los reenviados desde la dirección de Carlos.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { openSettings, settingsAnswer, settingsPath } from '../../testing/settings.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { settingsKit } from '../../views/standard/settings/settings-kit.ts';

const address = 'tickets@example.net';

async function openWithAddress(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await openSettings({
    [`GET ${settingsPath}`]: [200, settingsAnswer({ receiptsAddress: address })],
  });
  await waitFor(() => expect(settingsKit.mailAddress()).toBe(address));
}

describe('los tickets por mail', () => {
  it('settings-E08: «Copiar» la deja en el portapapeles para pegarla en el mail', async () => {
    const writeText = vi.fn(async () => undefined);
    await openWithAddress(writeText);
    expect(settingsKit.mailHint()).toBe(
      'Reenviá a esta dirección el mail del ticket. Solo se aceptan los que reenviás desde tu dirección; si el mail trae PDF, cada PDF es un ticket.',
    );
    await settingsKit.copyAddress();
    expect(writeText).toHaveBeenCalledWith(address);
    await waitFor(() => expect(frameKit.notice()).toBe('Dirección copiada'));
  });

  it('si el celular no deja copiar, dice que se copie a mano', async () => {
    await openWithAddress(async () => {
      throw new Error('NotAllowedError');
    });
    await settingsKit.copyAddress();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo copiar: tocá la dirección y copiala a mano.'),
    );
  });

  it('sin buzón en el servidor, no se ofrece', async () => {
    await openSettings();
    await settingsKit.waitForCosts();
    expect(settingsKit.mailAddress()).toBeNull();
  });
});
