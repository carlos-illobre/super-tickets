// El tema en Configuración (08 · R6.1): el mismo que el selector de día y noche de Inicio, guardado
// en este dispositivo.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSettings } from '../../testing/settings.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { homeKit } from '../../views/standard/app/home-kit.ts';
import { settingsKit } from '../../views/standard/settings/settings-kit.ts';

describe('el tema en Configuración', () => {
  it('settings-E12: con el tema claro, elegir oscuro acá pasa la aplicación a oscuro y el selector de Inicio lo muestra', async () => {
    await openSettings();
    await settingsKit.waitForCosts();
    expect(settingsKit.themeRow()).toBe(
      'OscuroLa primera vez toma el del celular; después vale lo que elijas acá.',
    );
    expect(settingsKit.themeDark()).toBe(false);
    await settingsKit.toggleTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    await waitFor(() => expect(settingsKit.themeDark()).toBe(true));
    await frameKit.go('Inicio');
    await waitFor(() => expect(homeKit.themeSwitch().dark).toBe(true));
  });
});
