// El juego de tickets de prueba (ADR-009): cada carpeta de tests/receipts/ con sus fotos, su
// expected.json (validado con su contrato y sus topes) y las respuestas grabadas de la IA, una por
// entrada y por modelo.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Recording } from '@carlos-illobre/ai-extract';
import * as z from 'zod/mini';

const text = z.string().check(z.maxLength(200));
const cents = z.int();
const discount = z.object({ name: text, amountCents: cents });

// La compra que debería quedar, con los nombres de la compra leída ya convertidos.
const expectedPurchase = z.object({
  store: z.object({ tradeName: text, taxId: z.nullable(text) }),
  branch: z.object({ number: z.nullable(text), address: z.nullable(text) }),
  date: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
  time: z.nullable(z.string().check(z.regex(/^\d{2}:\d{2}$/))),
  receiptNumber: z.nullable(text),
  lines: z
    .array(
      z.object({
        description: text,
        code: z.nullable(text),
        quantityMilli: z.int(),
        unit: z.enum(['unit', 'kg']),
        unitPriceCents: z.nullable(cents),
        amountCents: cents,
        discounts: z.array(discount).check(z.maxLength(50)),
      }),
    )
    .check(z.minLength(1), z.maxLength(300)),
  footerDiscounts: z.array(discount).check(z.maxLength(50)),
  subtotalCents: z.nullable(cents),
  totalCents: cents,
  unitCount: z.nullable(z.int()),
});
export type ExpectedPurchase = z.infer<typeof expectedPurchase>;

export const expectedFile = z.object({
  // Cada entrada, una lista de archivos en orden; todas tienen que dar lo mismo (02 · E02).
  inputs: z
    .array(
      z
        .array(z.string().check(z.regex(/^[\w-]+\.(jpg|jpeg)$/)))
        .check(z.minLength(1), z.maxLength(20)),
    )
    .check(z.minLength(1), z.maxLength(10)),
  qr: z.nullable(
    z.object({ taxId: z.string(), date: z.string(), receiptNumber: z.string(), totalCents: cents }),
  ),
  expected: expectedPurchase,
  // Lo que tiene que quedar después de los controles (02 · R3).
  after: z.object({ itemCount: z.int(), isBalanced: z.boolean(), flags: z.array(z.string()) }),
});

const recording = z.object({
  handMade: z.boolean(),
  requestHash: z.string(),
  request: z.unknown(),
  response: z.object({ status: z.int(), contentType: z.string(), body: z.string() }),
});

export type TicketInput = { name: string; files: readonly string[] };
export type Ticket = Omit<z.infer<typeof expectedFile>, 'inputs'> & {
  name: string;
  dir: string;
  inputs: readonly TicketInput[];
};

// «full», «top+bottom»: los archivos sin su extensión.
export const inputName = (files: readonly string[]) =>
  files.map((file) => file.replace(/\.[^.]+$/, '')).join('+');

// Hasta 500 tickets (diseño de reader-comparison, «Seguridad»).
const maxTickets = 500;

export function loadTicket(root: string, name: string): Ticket {
  const dir = join(root, name);
  const parsed = expectedFile.safeParse(
    JSON.parse(readFileSync(join(dir, 'expected.json'), 'utf8')),
  );
  if (!parsed.success)
    throw new Error(`${name}/expected.json no cumple el formato: ${parsed.error.message}`);
  const inputs = parsed.data.inputs.map((files) => ({ name: inputName(files), files }));
  return { ...parsed.data, name, dir, inputs };
}

// Los tickets del juego: las carpetas que tienen expected.json, en orden.
export function listTickets(root: string): Ticket[] {
  const names = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, 'expected.json')))
    .map((entry) => entry.name)
    .sort();
  if (names.length > maxTickets) throw new Error(`El juego tiene más de ${maxTickets} tickets`);
  return names.map((name) => loadTicket(root, name));
}

export const recordingPath = (ticket: Ticket, model: string, input: TicketInput) =>
  join(ticket.dir, 'recorded', model, `${input.name}.http.json`);

// La grabación de una entrada con ese modelo, si la hay.
export function readRecording(path: string): Recording | undefined {
  if (!existsSync(path)) return undefined;
  return recording.parse(JSON.parse(readFileSync(path, 'utf8')));
}
