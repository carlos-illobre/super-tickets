// La entrada de `pnpm receipts:record <ticket>` y `pnpm receipts:compare [--live] [--model <m>]`
// (ADR-009): lee los argumentos y la clave del entorno, llama al comando y escribe su informe. Queda
// fuera de la cobertura (vitest.config.ts, ADR-006): lo que hace está en commands.ts, con pruebas.
// El modelo es el de --model, o RECEIPT_READER_MODEL, o el que usa el servidor (ADR-010).
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { localImages } from '@carlos-illobre/images/local';
import { compareTickets, recordTicket } from './commands.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { live: { type: 'boolean', default: false }, model: { type: 'string' } },
});
const [command, ticket] = positionals;
const options = {
  root: join(import.meta.dirname, '../../../../tests/receipts'),
  model: values.model ?? process.env.RECEIPT_READER_MODEL ?? 'claude-haiku-5-5',
  apiKey: process.env.ANTHROPIC_API_KEY,
  images: localImages(),
  fetch: globalThis.fetch,
};

async function run(): Promise<string[]> {
  if (command === 'record' && ticket) return recordTicket(ticket, options);
  if (command === 'compare') return compareTickets({ ...options, live: values.live });
  throw new Error(
    'Uso: receipts:record <carpeta del ticket> | receipts:compare [--live] [--model <modelo>]',
  );
}

try {
  console.log((await run()).join('\n'));
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
