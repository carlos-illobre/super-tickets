// El servidor de las pruebas de punta a punta (ADR-006): el de verdad, con la base en memoria y un
// Google de prueba en lugar del de verdad. Al lado, en otro puerto, ese Google firma el pase de la
// cuenta y el nonce que la prueba le pida, como lo haría el botón de Google. Queda fuera de la
// cobertura: solo arranca; lo que arma se prueba con el servidor de prueba. Su reloj arranca en el
// momento que fijan las pruebas (E2E_NOW, tests/e2e/now.ts) y corre desde ahí: no depende de la fecha
// de la máquina. Tiene el buzón configurado, con un buzón de prueba: GET /mail?from=… le entrega un
// mail firmado con la foto del ticket de Diarco, como lo dejaría Gmail.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { replayFetch } from '@carlos-illobre/ai-extract';
import { inMemoryAudit } from '@carlos-illobre/audit';
import { localImages } from '@carlos-illobre/images/local';
import { bytesOf, composeMail, receivedBy, testSigner } from '@carlos-illobre/mail-in/testing';
import { createTestGoogle } from '@carlos-illobre/sign-in/testing';
import { inMemoryUrl, memoryFiles } from '@carlos-illobre/storage';
import { serve } from '@hono/node-server';
import { createClaudeReader } from '../adapters/receipt-readers/claude/index.ts';
import { createServer } from '../app.ts';
import type { ReceiptReader } from '../modules/receipt-reader/index.ts';
import type { MailHandlers } from '../modules/receipt-upload/index.ts';
import { createModules } from '../modules.ts';
import type { Config } from '../platform/config.ts';
import { loadTicket, readRecording, recordingPath } from '../tools/receipts/test-set.ts';
import { testMasterKey, testServices } from './services.ts';

const e2eModel = 'claude-haiku-5-5';

export const e2eConfig: Config = {
  VERSION: 'e2e',
  PORT: 3000,
  PUBLIC_ORIGIN: 'http://localhost:4173',
  DATABASE_URL: inMemoryUrl,
  TRUSTED_PROXY: '127.0.0.1',
  AUDIT_PATH: inMemoryAudit,
  GOOGLE_CLIENT_ID: 'cliente-e2e',
  OWNER_GOOGLE_EMAIL: 'carlos@example.com',
  RECEIPT_READER_MODEL: e2eModel,
  // Las pruebas usan el almacén en memoria y las imágenes en el mismo proceso.
  FILES_PATH: '/no-se-usa',
  IMAGES_URL: 'http://no-se-usa.test',
  // El buzón, con direcciones de prueba.
  MAILBOX_HOST: 'imap.example.net',
  MAILBOX_USER: 'tickets@example.net',
  MAILBOX_PASSWORD: 'clave-e2e',
  RECEIPTS_ADDRESS: 'tickets@example.net',
  OWNER_MAIL_ADDRESS: 'carlos@example.com',
  // Para guardar los servicios desde Configuración.
  SERVICES_MASTER_KEY: testMasterKey,
};
export const e2eGooglePort = 3001;

// El lector con IA de verdad, con las respuestas grabadas del ticket de Diarco en lugar de la API:
// la huella del pedido no mira las fotos, así que cualquier foto de la prueba se lee como Diarco.
const diarco = loadTicket(
  join(import.meta.dirname, '../../../tests/receipts'),
  'diarco-barrio-2026-12-06',
);
const recordings = diarco.inputs.flatMap(
  (input) => readRecording(recordingPath(diarco, e2eModel, input)) ?? [],
);
const claude = createClaudeReader({
  credentials: () => ({ apiKey: 'clave-e2e', model: e2eModel }),
  fetch: replayFetch(recordings),
});
// Para llevar un ticket a revisión, la prueba le pide que la próxima lectura lea otro total
// (GET /next-total?total=75.832,15, abajo): así no cierra. Para que no sea repetido, otro número
// (GET /next-number?number=…).
let nextTotal: string | null = null;
let nextNumber: string | null = null;
const e2eReader: ReceiptReader = {
  id: claude.id,
  reportsSteps: claude.reportsSteps,
  async read(input, options) {
    const result = await claude.read(input, options);
    const changes = {
      ...(nextTotal === null ? {} : { total: nextTotal }),
      ...(nextNumber === null ? {} : { receiptNumber: nextNumber }),
    };
    nextTotal = null;
    nextNumber = null;
    return result.ok ? { ...result, transcript: { ...result.transcript, ...changes } } : result;
  },
};
// La hora de las pruebas: la de E2E_NOW más lo que pasó desde que arrancó el servidor.
const startedAt = Date.now();
const e2eStart = new Date(process.env.E2E_NOW ?? '').getTime();
if (Number.isNaN(e2eStart)) throw new Error('Falta E2E_NOW, el momento de las pruebas');
const clock = { now: () => new Date(e2eStart + Date.now() - startedAt) };

// El buzón de prueba: guarda a quién entregarle los mails, firmados con una llave de prueba.
let mailbox: MailHandlers | undefined;
const signer = testSigner('example.com');
const photo = readFileSync(join(diarco.dir, 'full.jpg'));
async function deliver(from: string) {
  const raw = composeMail({
    from,
    to: e2eConfig.RECEIPTS_ADDRESS as string,
    messageId: `<${Date.now()}@example.com>`,
    attachments: [{ filename: 'ticket.jpg', contentType: 'image/jpeg', bytes: photo }],
  });
  await mailbox?.onMail(bytesOf(receivedBy(await signer.sign(raw), 'mx.google.com')));
}

const google = await createTestGoogle(e2eConfig.GOOGLE_CLIENT_ID);
const modules = createModules({
  receiptReader: e2eReader,
  signIn: { googleKeys: google.keys },
  services: testServices,
  mail: {
    mailbox: {
      listen: (_account, handlers) => {
        mailbox = handlers;
        return { stop: async () => undefined };
      },
    },
    resolver: signer.resolver,
  },
});
const { http, jobs } = await createServer(e2eConfig, modules, {
  clock,
  files: memoryFiles(),
  images: localImages(),
});
jobs.start();
serve({ fetch: http.fetch, port: e2eConfig.PORT, hostname: '127.0.0.1' });

// GET /credential?email=…&nonce=…: el pase de esa cuenta para ese nonce. GET /next-total?total=… y
// /next-number?number=…: el total o el número que lee la próxima lectura. GET /mail?from=…: un mail
// con la foto del ticket, desde esa dirección.
serve({
  port: e2eGooglePort,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/next-total') {
      nextTotal = url.searchParams.get('total');
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/next-number') {
      nextNumber = url.searchParams.get('number');
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/mail') {
      await deliver(url.searchParams.get('from') ?? '');
      return new Response(null, { status: 204 });
    }
    const email = url.searchParams.get('email') ?? '';
    const nonce = url.searchParams.get('nonce') ?? '';
    return new Response(await google.credential({ sub: `sub-${email}`, email, nonce }));
  },
});
