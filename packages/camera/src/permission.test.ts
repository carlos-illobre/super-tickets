// Cómo darle permiso a la cámara, según dónde corre la aplicación.
import { describe, expect, it } from 'vitest';
import { permissionHelp } from './permission.ts';

describe('el permiso de la cámara', () => {
  it('dice cómo darlo en el celular o en el navegador', () => {
    const android = 'Mozilla/5.0 (Linux; Android 14) Chrome/120.0 Mobile Safari/537';
    expect(permissionHelp(android, true, 'Super Tickets')).toBe(
      'Dáselo en el celular: Ajustes → Aplicaciones → Super Tickets → Permisos → Cámara.',
    );
    expect(permissionHelp(android, false, 'Super Tickets')).toContain('«Permisos»');
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605 Mobile/15E148';
    expect(permissionHelp(iphone, true, 'Super Tickets')).toContain('Ajustes → Safari');
    expect(permissionHelp('Mozilla/5.0 (Macintosh) Version/17.0 Safari/605', false, 'S')).toContain(
      'Safari',
    );
    expect(permissionHelp('Mozilla/5.0 (Android 14; Mobile) Firefox/120.0', false, 'S')).toContain(
      'sacá el bloqueo',
    );
    expect(permissionHelp('Otro', false, 'S')).toContain('ajustes del navegador');
  });
});
