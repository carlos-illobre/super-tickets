// El tema claro y oscuro (00 · R1.6).
import { cleanup, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openApp } from '../../testing/open.ts';
import { homeKit } from '../../views/standard/app/home-kit.ts';

const shownTheme = () => document.documentElement.getAttribute('data-theme');

describe('el tema', () => {
  it('sin la aplicación abierta, el conductor avisa que no está el selector', () => {
    expect(() => homeKit.themeSwitch()).toThrow('No está el selector de día y noche');
  });

  it('app-E16: con el sistema en modo oscuro, la primera vez se ve en tema oscuro', async () => {
    await openApp({ systemDark: true });
    expect(shownTheme()).toBe('dark');
    expect(homeKit.themeSwitch()).toEqual({ dark: true, label: 'Tema oscuro' });
  });

  it('app-E17: elegido el claro, se ve claro al volver a abrir aunque el sistema esté oscuro', async () => {
    await openApp({ systemDark: true });
    await homeKit.toggleTheme();
    expect(shownTheme()).toBe('light');
    expect(homeKit.themeSwitch().dark).toBe(false);
    cleanup();
    await openApp({ systemDark: true });
    expect(shownTheme()).toBe('light');
    expect(homeKit.themeSwitch().dark).toBe(false);
  });

  it('el selector está siempre a la vista, en Inicio, junto al nombre de la aplicación', async () => {
    await openApp();
    expect(screen.getByRole('heading', { name: 'Super Tickets' })).toBeTruthy();
    expect(homeKit.themeSwitch()).toEqual({ dark: false, label: 'Tema oscuro' });
    await homeKit.toggleTheme();
    expect(shownTheme()).toBe('dark');
  });
});
