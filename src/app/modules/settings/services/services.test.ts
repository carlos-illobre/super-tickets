// Los servicios en Configuración (08 · R7; pantallas 1 y 3): cómo se ven, «Probar» y lo que se
// valida, sin guardar.

import type { ServicesView } from '@super-tickets/shared/contracts/services';
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import type { Route } from '../../../testing/server.ts';
import {
  openSettings,
  servicesAnswer,
  settingsAnswer,
  settingsPath,
} from '../../../testing/settings.ts';
import { servicesKit as kit } from '../../../views/standard/settings/services-kit.ts';

export const fromServer: ServicesView = servicesAnswer({
  ai: {
    apiKey: { last4: 'Xk9Q', source: 'server' },
    model: { value: 'claude-haiku-5-5', source: 'server' },
  },
  mail: {
    host: { value: 'imap.gmail.com', source: 'server' },
    user: { value: 'tickets@example.net', source: 'server' },
    password: { last4: 'wxyz', source: 'server' },
    receiptsAddress: { value: 'tickets@example.net', source: 'server' },
    ownerAddress: { value: 'carlos@example.com', source: 'app' },
    missing: [],
  },
});

export const openServices = async (
  services: ServicesView = fromServer,
  routes: Record<string, Route> = {},
) => {
  const server = await openSettings({
    [`GET ${settingsPath}`]: [200, settingsAnswer({ services })],
    ...routes,
  });
  await kit.waitForRows();
  return server;
};

describe('cómo se ven los servicios', () => {
  it('settings-E13: la clave del servidor, por cómo termina y de dónde sale', async () => {
    await openServices();
    expect(kit.rows()).toEqual([
      [
        'La IA que lee los tickets',
        'Clave: configurada, termina en …Xk9Q · del servidor',
        'Modelo: Claude Haiku 5.5 · del servidor',
      ],
      [
        'Los tickets por mail',
        'tickets@example.net · del servidor',
        'Contraseña: configurada, termina en …wxyz · del servidor',
      ],
    ]);
    expect(kit.hint()).toBe(
      'Guardar un servicio pide la huella otra vez. Las claves no se muestran nunca.',
    );
  });

  it('settings-E26: sin contraseña en ningún lado, el mail dice qué falta; sin nada, «sin configurar»', async () => {
    await openServices(
      servicesAnswer({
        ai: { apiKey: { last4: null, source: 'app' }, model: { value: null, source: 'none' } },
        mail: {
          ...fromServer.mail,
          password: { last4: null, source: 'none' },
          missing: ['password'],
        },
      }),
    );
    expect(kit.rows()[0]).toEqual([
      'La IA que lee los tickets',
      'Clave: configurada · guardado en la aplicación',
      'Modelo: sin configurar',
    ]);
    expect(kit.warn()).toBe('Faltan datos: la contraseña de aplicación');
  });

  it('sin nada configurado, las hojas arrancan vacías, con el primer modelo y «Sin configurar»', async () => {
    await openServices(servicesAnswer());
    expect(kit.warn()).toBe(
      'Faltan datos: el servidor de la casilla, la casilla, la contraseña de aplicación, la dirección de los tickets, tu dirección',
    );
    await kit.open('La IA que lee los tickets');
    expect(kit.note('Clave de Anthropic')).toBe('Sin configurar');
    expect(kit.models()).toEqual(['Haiku 5.5 ✓', 'Sonnet 5.5', 'Opus 5.5']);
    await kit.close();
    await kit.open('Los tickets por mail');
    expect(kit.value('Servidor de la casilla')).toBe('');
    expect(kit.note('Casilla')).toBe('Sin configurar');
  });

  it('settings-E25: sin lo que hace falta en el servidor, se ven y no se abren', async () => {
    await openServices({ ...fromServer, canSave: false });
    expect(kit.canOpen()).toBe(false);
    expect(kit.hint()).toBe('Para guardar desde acá falta un paso en el servidor.');
  });

  it('settings-R7.11: sin conexión no se abren; con la hoja abierta, «Probar» y «Guardar» se apagan', async () => {
    const server = await openServices();
    await kit.open('La IA que lee los tickets');
    server.goOffline();
    await waitFor(() => expect(kit.canSave()).toBe(false));
    expect(kit.canTest()).toBe(false);
    await kit.close();
    expect(kit.canOpen()).toBe(false);
  });
});

describe('la hoja de la IA', () => {
  it('la clave vacía con cómo termina la que vale; el modelo para elegir, con de dónde sale', async () => {
    await openServices();
    await kit.open('La IA que lee los tickets');
    expect(kit.value('Clave de Anthropic')).toBe('');
    expect(kit.note('Clave de Anthropic')).toBe(
      'Configurada, termina en …Xk9Q · Del servidor. Dejalo vacío para seguir con esta.',
    );
    expect(kit.models()).toEqual(['Haiku 5.5 ✓', 'Sonnet 5.5', 'Opus 5.5']);
    expect(kit.modelNote()).toBe(
      'Del servidor. Haiku es el más barato; probalo con el juego de prueba antes de cambiar.',
    );
    expect(kit.hasClear('Borrar la clave guardada')).toBe(false);
    await kit.chooseModel('Opus 5.5');
    expect(kit.models()).toEqual(['Haiku 5.5', 'Sonnet 5.5', 'Opus 5.5 ✓']);
    await kit.close();
    expect(kit.isOpen()).toBe(false);
  });

  it('settings-E14: «Probando…» y después «Anda», con la clave escrita y sin guardar', async () => {
    let answer: (reply: [number, unknown]) => void = () => undefined;
    const server = await openServices(fromServer, {
      'POST /api/settings/services/ai/test': () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    });
    await kit.open('La IA que lee los tickets');
    await kit.type('Clave de Anthropic', 'sk-ant-nueva');
    await kit.test();
    await waitFor(() => expect(kit.testStatus()).toBe('Probando…'));
    expect(kit.canTest()).toBe(false);
    answer([200, { ok: true }]);
    await waitFor(() =>
      expect(kit.testStatus()).toBe('AndaLa clave sirve y el modelo existe. No se gastó nada.'),
    );
    expect(server.calls.at(-1)).toEqual({
      route: 'POST /api/settings/services/ai/test',
      body: { model: 'claude-haiku-5-5', apiKey: 'sk-ant-nueva' },
    });
    // Un cambio vuelve a empezar.
    await kit.chooseModel('Sonnet 5.5');
    expect(kit.testStatus()).toBeNull();
  });

  it('cerrar la hoja mientras prueba no deja nada a medias', async () => {
    let answer: (reply: [number, unknown]) => void = () => undefined;
    await openServices(fromServer, {
      'POST /api/settings/services/ai/test': () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    });
    await kit.open('La IA que lee los tickets');
    await kit.test();
    await kit.close();
    answer([200, { ok: true }]);
    await waitFor(() => expect(kit.isOpen()).toBe(false));
    await kit.open('La IA que lee los tickets');
    expect(kit.testStatus()).toBeNull();
  });

  it('settings-E15: una clave que no anda, un modelo que no existe o sin llegar: «No anda» con qué hacer', async () => {
    const reply: { now: Route } = { now: [200, { ok: false, problem: 'rejected-key' }] };
    await openServices(fromServer, {
      'POST /api/settings/services/ai/test': () => reply.now as never,
    });
    await kit.open('La IA que lee los tickets');
    await kit.test();
    await waitFor(() =>
      expect(kit.testStatus()).toBe(
        'No andaLa clave no sirve: revisá que esté completa en la consola de Anthropic.',
      ),
    );
    reply.now = [200, { ok: false, problem: 'unknown-model' }];
    await kit.test();
    await waitFor(() => expect(kit.testStatus()).toBe('No andaEl modelo no existe: elegí otro.'));
    reply.now = [500, { error: 'unexpected' }];
    await kit.test();
    await waitFor(() =>
      expect(kit.testStatus()).toBe('No andaNo se pudo llegar a Anthropic, probá de nuevo.'),
    );
  });

  it('una clave de más de 200 caracteres no se prueba', async () => {
    const server = await openServices();
    await kit.open('La IA que lee los tickets');
    await kit.type('Clave de Anthropic', 'x'.repeat(201));
    await kit.test();
    expect(kit.fieldError('Clave de Anthropic')).toBe('Es demasiado larga');
    expect(server.asked()).not.toContain('POST /api/settings/services/ai/test');
  });
});
