// El servidor de las pruebas de punta a punta (ADR-006): el de verdad, con la base en memoria y un
// Google de prueba en lugar del de verdad. Al lado, en otro puerto, ese Google firma el pase de la
// cuenta y el nonce que la prueba le pida, como lo haría el botón de Google. Queda fuera de la
// cobertura: solo arranca; lo que arma se prueba con el servidor de prueba. Su reloj arranca en el
// momento que fijan las pruebas (E2E_NOW, tests/e2e/now.ts) y corre desde ahí: no depende de la fecha
// de la máquina.

import { join } from 'node:path';
import { replayFetch } from '@carlos-illobre/ai-extract';
import { inMemoryAudit } from '@carlos-illobre/audit';
import { localImages } from '@carlos-illobre/images/local';
import { createTestGoogle } from '@carlos-illobre/sign-in/testing';
import { inMemoryUrl, memoryFiles } from '@carlos-illobre/storage';
import { serve } from '@hono/node-server';
import { createClaudeReader } from '../adapters/receipt-readers/claude/index.ts';
import { createServer } from '../app.ts';
import type { ReceiptReader } from '../modules/receipt-reader/index.ts';
import { createModules } from '../modules.ts';
import type { Config } from '../platform/config.ts';
import { loadTicket, readRecording, recordingPath } from '../tools/receipts/test-set.ts';

export const e2eConfig: Config = {
  VERSION: 'e2e',
  PORT: 3000,
  PUBLIC_ORIGIN: 'http://localhost:4173',
  DATABASE_URL: inMemoryUrl,
  TRUSTED_PROXY: '127.0.0.1',
  AUDIT_PATH: inMemoryAudit,
  GOOGLE_CLIENT_ID: 'cliente-e2e',
  OWNER_GOOGLE_EMAIL: 'carlos@example.com',
  RECEIPT_READER_MODEL: 'claude-haiku-5-5',
  // Las pruebas usan el almacén en memoria y las imágenes en el mismo proceso.
  FILES_PATH: '/no-se-usa',
  IMAGES_URL: 'http://no-se-usa.test',
};
export const e2eGooglePort = 3001;

// El lector con IA de verdad, con las respuestas grabadas del ticket de Diarco en lugar de la API:
// la huella del pedido no mira las fotos, así que cualquier foto de la prueba se lee como Diarco.
const diarco = loadTicket(
  join(import.meta.dirname, '../../../tests/receipts'),
  'diarco-barrio-2026-12-06',
);
const recordings = diarco.inputs.flatMap(
  (input) => readRecording(recordingPath(diarco, e2eConfig.RECEIPT_READER_MODEL, input)) ?? [],
);
const claude = createClaudeReader({
  apiKey: 'clave-e2e',
  model: e2eConfig.RECEIPT_READER_MODEL,
  fetch: replayFetch(recordings),
});
// Para llevar un ticket a revisión, la prueba le pide que la próxima lectura lea otro total
// (GET /next-total?total=75.832,15, abajo): así no cierra.
let nextTotal: string | null = null;
const e2eReader: ReceiptReader = {
  id: claude.id,
  reportsSteps: claude.reportsSteps,
  async read(input, options) {
    const result = await claude.read(input, options);
    const total = nextTotal;
    nextTotal = null;
    return result.ok && total !== null
      ? { ...result, transcript: { ...result.transcript, total } }
      : result;
  },
};
// La hora de las pruebas: la de E2E_NOW más lo que pasó desde que arrancó el servidor.
const startedAt = Date.now();
const e2eStart = new Date(process.env.E2E_NOW ?? '').getTime();
if (Number.isNaN(e2eStart)) throw new Error('Falta E2E_NOW, el momento de las pruebas');
const clock = { now: () => new Date(e2eStart + Date.now() - startedAt) };

const google = await createTestGoogle(e2eConfig.GOOGLE_CLIENT_ID);
const { http, jobs } = await createServer(
  e2eConfig,
  createModules({ receiptReader: e2eReader, signIn: { googleKeys: google.keys } }),
  { clock, files: memoryFiles(), images: localImages() },
);
jobs.start();
serve({ fetch: http.fetch, port: e2eConfig.PORT, hostname: '127.0.0.1' });

// GET /credential?email=…&nonce=…: el pase de esa cuenta para ese nonce. GET /next-total?total=…:
// el total que lee la próxima lectura.
serve({
  port: e2eGooglePort,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/next-total') {
      nextTotal = url.searchParams.get('total');
      return new Response(null, { status: 204 });
    }
    const email = url.searchParams.get('email') ?? '';
    const nonce = url.searchParams.get('nonce') ?? '';
    return new Response(await google.credential({ sub: `sub-${email}`, email, nonce }));
  },
});
