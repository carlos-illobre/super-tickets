// La hoja del mail en Configuración (08 · R7.3, R7.4, R7.9; pantalla 3): de dónde sale cada dato,
// «Probar» la casilla y lo que se valida, sin guardar.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import type { Route } from '../../../testing/server.ts';
import { servicesKit as kit } from '../../../views/standard/settings/services-kit.ts';
import { fromServer, openServices } from './services.test.ts';

describe('la hoja del mail', () => {
  it('settings-E20: los datos con de dónde salen; probar entra a la casilla, o la casilla no acepta', async () => {
    const reply: { now: Route } = { now: [200, { ok: true }] };
    const server = await openServices(fromServer, {
      'POST /api/settings/services/mail/test': () => reply.now as never,
    });
    await kit.open('Los tickets por mail');
    expect(kit.value('Servidor de la casilla')).toBe('imap.gmail.com');
    expect(kit.note('Tu dirección, desde la que reenviás')).toBe('Guardado en la aplicación');
    await kit.test();
    await waitFor(() => expect(kit.testStatus()).toBe('AndaSe entró a la casilla.'));
    expect(server.calls.at(-1)?.body).toEqual({
      host: 'imap.gmail.com',
      user: 'tickets@example.net',
    });
    reply.now = [200, { ok: false, problem: 'rejected' }];
    await kit.type('Contraseña de aplicación', 'otra-mala');
    await kit.test();
    await waitFor(() =>
      expect(kit.testStatus()).toBe(
        'No andaLa casilla no aceptó la contraseña: generá otra contraseña de aplicación en la cuenta de Google.',
      ),
    );
    expect(server.calls.at(-1)?.body).toMatchObject({ password: 'otra-mala' });
    reply.now = [200, { ok: false, problem: 'unreachable' }];
    await kit.test();
    await waitFor(() =>
      expect(kit.testStatus()).toBe('No andaNo se pudo llegar al servidor de la casilla.'),
    );
  });

  it('settings-E21: otra casilla sin escribir la contraseña: «Escribí la contraseña para probar otra casilla»', async () => {
    await openServices(fromServer, {
      'POST /api/settings/services/mail/test': [400, { error: 'password-required' }],
    });
    await kit.open('Los tickets por mail');
    await kit.type('Servidor de la casilla', 'imap.otro.example');
    await kit.test();
    await waitFor(() =>
      expect(kit.fieldError('Contraseña de aplicación')).toBe(
        'Escribí la contraseña para probar otra casilla',
      ),
    );
    expect(kit.testStatus()).toBeNull();
  });

  it('un servidor que no es un nombre o una casilla vacía no se prueban', async () => {
    const server = await openServices();
    await kit.open('Los tickets por mail');
    await kit.type('Servidor de la casilla', '10.0.0.1');
    await kit.type('Casilla', '');
    await kit.test();
    expect(kit.fieldError('Servidor de la casilla')).toBe(
      'Escribí el nombre del servidor, como imap.gmail.com',
    );
    expect(kit.fieldError('Casilla')).toBe('Falta este dato');
    expect(server.asked()).not.toContain('POST /api/settings/services/mail/test');
  });
});
