// `pnpm receipts:record` y `pnpm receipts:compare` (ADR-009, ADR-010): grabar de verdad las
// respuestas de la IA para el juego de prueba (cuesta) y leer el juego, con las grabaciones o con
// `--live`, para ver cuánto acierta un modelo. Las fotos pasan antes por el mismo achique que en el
// servidor (`images.normalize`); una foto con datos internos no se graba.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { type Recording, recordingFetch, replayFetch } from '@carlos-illobre/ai-extract';
import { findPhotoMetadata } from '@carlos-illobre/checks';
import type { Images } from '@carlos-illobre/images';
import { formatReadingCost } from '@super-tickets/shared/format';
import { createClaudeReader } from '../../adapters/receipt-readers/claude/index.ts';
import { toReadPurchase } from '../../modules/receipt-reader/convert.ts';
import type { ReaderResult } from '../../modules/receipt-reader/index.ts';
import { type Comparison, compareReading } from './compare.ts';
import {
  listTickets,
  loadTicket,
  readRecording,
  recordingPath,
  type Ticket,
  type TicketInput,
} from './test-set.ts';

export type ToolOptions = {
  // La carpeta del juego: tests/receipts.
  root: string;
  model: string;
  apiKey: string | undefined;
  images: Images;
  fetch: typeof globalThis.fetch;
};

async function photos(ticket: Ticket, input: TicketInput, images: Images) {
  return Promise.all(
    input.files.map(async (file) => {
      const bytes = await images.normalize(new Uint8Array(readFileSync(join(ticket.dir, file))));
      if (bytes === 'unreadable') throw new Error(`${ticket.name}/${file} no se puede abrir`);
      return { bytes, mediaType: 'image/jpeg' as const };
    }),
  );
}

async function read(
  ticket: Ticket,
  input: TicketInput,
  options: ToolOptions,
  fetch: typeof globalThis.fetch,
) {
  const credentials = { apiKey: options.apiKey, model: options.model };
  const reader = createClaudeReader({ credentials: () => credentials, fetch });
  const images = await photos(ticket, input, options.images);
  const started = performance.now();
  const result = await reader.read(
    { kind: 'images', images },
    { signal: AbortSignal.timeout(120_000), onStep: () => {} },
  );
  return { result, ms: Math.round(performance.now() - started) };
}

// Llama de verdad, una vez por entrada, y guarda cada respuesta en recorded/<modelo>/.
export async function recordTicket(name: string, options: ToolOptions): Promise<string[]> {
  if (!options.apiKey) throw new Error('Falta ANTHROPIC_API_KEY: grabar llama de verdad a la IA');
  const withMetadata = findPhotoMetadata(options.root, name);
  if (withMetadata.length > 0) throw new Error(withMetadata.join('\n'));
  const ticket = loadTicket(options.root, name);
  const report: string[] = [];
  for (const input of ticket.inputs) {
    let recorded: Recording | undefined;
    const fetch = recordingFetch(options.fetch, (r) => {
      recorded = r;
    });
    const { result } = await read(ticket, input, options, fetch);
    const path = recordingPath(ticket, options.model, input);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(recorded, null, 2)}\n`);
    report.push(
      `${name}/${input.name}: ${outcome(result)} · ${formatReadingCost(result.costMicroUsd)}`,
    );
  }
  return report;
}

const outcome = (result: ReaderResult) => (result.ok ? 'leído' : `falló (${result.failure.kind})`);

type Row = { label: string; result: ReaderResult; ms: number; comparison: Comparison | null };

function rowText({ label, result, ms, comparison }: Row): string[] {
  const cost = formatReadingCost(result.costMicroUsd);
  if (comparison === null) return [`${label}: ${outcome(result)} · ${ms} ms · ${cost}`];
  const { right, total, unread, errors, afterErrors } = comparison;
  return [
    `${label}: ${right}/${total} datos · ${unread} sin leer · ${ms} ms · ${cost}`,
    ...[...errors, ...afterErrors].map(
      (e) =>
        `  ${e.field}: se esperaba ${JSON.stringify(e.expected)}, se leyó ${JSON.stringify(e.read)}`,
    ),
  ];
}

const percent = (part: number, whole: number) =>
  `${whole === 0 ? 0 : Math.round((part / whole) * 100)} %`;

function summary(rows: readonly Row[]): string[] {
  const compared = rows.flatMap(({ comparison }) => (comparison ? [comparison] : []));
  const fields = compared.reduce((sum, c) => sum + c.total, 0);
  const right = compared.reduce((sum, c) => sum + c.right, 0);
  const unread = compared.reduce((sum, c) => sum + c.unread, 0);
  const perfect = compared.filter((c) => c.errors.length + c.afterErrors.length === 0).length;
  const cost = rows.reduce((sum, row) => sum + row.result.costMicroUsd, 0);
  const ms = Math.max(0, ...rows.map((row) => row.ms));
  return [
    `Datos acertados: ${percent(right, fields)} (${right}/${fields}), ${unread} sin leer`,
    `Tickets sin error: ${percent(perfect, rows.length)} (${perfect}/${rows.length})`,
    `Tiempo máximo: ${ms} ms · Costo total: ${formatReadingCost(cost)}`,
  ];
}

// Una entrada, con lo grabado o de verdad: sin grabación para ese modelo vuelve como pedido
// rechazado.
async function compareInput(ticket: Ticket, input: TicketInput, options: CompareOptions) {
  const recorded = readRecording(recordingPath(ticket, options.model, input));
  const fetch = options.live ? options.fetch : replayFetch(recorded ? [recorded] : []);
  // Lo grabado no sale a la red: no hace falta la clave.
  const apiKey = options.live ? options.apiKey : 'no-se-usa';
  const { result, ms } = await read(ticket, input, { ...options, apiKey }, fetch);
  const comparison = result.ok ? compareReading(ticket, toReadPurchase(result.transcript)) : null;
  return { label: `${ticket.name}/${input.name}`, result, ms, comparison };
}

export type CompareOptions = ToolOptions & { live: boolean };

// Lee cada entrada de cada ticket y la compara con lo esperado.
export async function compareTickets(options: CompareOptions): Promise<string[]> {
  const rows: Row[] = [];
  for (const ticket of listTickets(options.root)) {
    for (const input of ticket.inputs) rows.push(await compareInput(ticket, input, options));
  }
  return [...rows.flatMap(rowText), '', ...summary(rows)];
}
