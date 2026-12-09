// Grabar y comparar (ADR-009): `receipts:record` llama a la IA (acá, una de mentira), guarda cada
// respuesta y se niega sin clave o con fotos con datos internos; `receipts:compare` cuenta los datos
// acertados, los errados y los no leídos, con lo grabado o de verdad.
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sseBody } from '@carlos-illobre/ai-extract/testing';
import { localImages } from '@carlos-illobre/images/local';
import { plain, sideways } from '@carlos-illobre/images/testing';
import { describe, expect, it } from 'vitest';
import { diarcoTranscript } from '../../testing/receipts.ts';
import { compareTickets, recordTicket, type ToolOptions } from './commands.ts';

const ticket = 'diarco-barrio-2026-12-06';
const model = 'claude-haiku-5-5';

// Un juego con el ticket de Diarco y fotos chicas armadas en la prueba.
async function testSet() {
  const root = mkdtempSync(join(tmpdir(), 'juego-'));
  cpSync(
    join(import.meta.dirname, '../../../../tests/receipts', ticket, 'expected.json'),
    join(root, ticket, 'expected.json'),
    { recursive: true },
  );
  const photo = await plain(60, 80).jpeg().toBuffer();
  for (const file of ['full.jpg', 'top.jpg', 'bottom.jpg'])
    writeFileSync(join(root, ticket, file), photo);
  return root;
}

// La IA de mentira: contesta esta transcripción y anota cuántas veces la llamaron.
function ai(transcript: unknown) {
  const calls: string[] = [];
  const fetch: typeof globalThis.fetch = async (_input, init) => {
    calls.push(String(init?.body));
    const body = sseBody({
      model,
      text: JSON.stringify(transcript),
      chunk: 50,
      stopReason: 'end_turn',
      usage: { input_tokens: 4000, output_tokens: 1000 },
      thinking: true,
    });
    return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
  };
  return { fetch, calls };
}

const options = (root: string, fetch: typeof globalThis.fetch): ToolOptions => ({
  root,
  model,
  apiKey: 'clave-de-prueba',
  images: localImages(),
  fetch,
});

describe('grabar el juego de prueba', () => {
  it('graba una respuesta por entrada, sin la clave, y después se compara con ella', async () => {
    const root = await testSet();
    const read = ai(diarcoTranscript);
    expect(await recordTicket(ticket, options(root, read.fetch))).toEqual([
      `${ticket}/full: leído · US$ 0,001`,
      `${ticket}/top+bottom: leído · US$ 0,001`,
    ]);
    expect(read.calls).toHaveLength(2);
    const path = join(root, ticket, 'recorded', model, 'top+bottom.http.json');
    const saved = readFileSync(path, 'utf8');
    expect(JSON.parse(saved)).toMatchObject({ handMade: false, response: { status: 200 } });
    expect(saved).not.toContain('clave-de-prueba');
    const report = await compareTickets({ ...options(root, read.fetch), live: false });
    expect(report).toContain('Datos acertados: 100 % (72/72), 0 sin leer');
    expect(read.calls).toHaveLength(2);
  });

  it('sin clave no graba', async () => {
    const root = await testSet();
    await expect(
      recordTicket(ticket, { ...options(root, ai({}).fetch), apiKey: undefined }),
    ).rejects.toThrow('Falta ANTHROPIC_API_KEY');
  });

  it('una foto con datos internos no se graba', async () => {
    const root = await testSet();
    writeFileSync(join(root, ticket, 'top.jpg'), await sideways());
    await expect(recordTicket(ticket, options(root, ai(diarcoTranscript).fetch))).rejects.toThrow(
      'top.jpg: lleva datos internos',
    );
    expect(existsSync(join(root, ticket, 'recorded'))).toBe(false);
  });

  it('una foto que no se puede abrir lo dice', async () => {
    const root = await testSet();
    writeFileSync(join(root, ticket, 'full.jpg'), 'no es una foto');
    await expect(recordTicket(ticket, options(root, ai(diarcoTranscript).fetch))).rejects.toThrow(
      `${ticket}/full.jpg no se puede abrir`,
    );
  });
});

describe('comparar', () => {
  it('con --live llama de verdad y cuenta lo errado y lo no leído', async () => {
    const root = await testSet();
    const [first, ...rest] = diarcoTranscript.lines;
    const wrong = {
      ...diarcoTranscript,
      date: null,
      total: '77.082,16',
      lines: [{ ...first, quantity: '2' }, ...rest, first],
    };
    const read = ai(wrong);
    const report = await compareTickets({ ...options(root, read.fetch), live: true });
    expect(read.calls).toHaveLength(2);
    expect(report.slice(0, 6)).toEqual([
      expect.stringMatching(new RegExp(`^${ticket}/full: 33/41 datos · 1 sin leer · `)),
      '  date: se esperaba "2026-12-06", se leyó null',
      '  totalCents: se esperaba 7708215, se leyó 7708216',
      '  lines.0.quantityMilli: se esperaba 1000, se leyó 2000',
      '  lines.6.code: se esperaba undefined, se leyó "8445291121904"',
      expect.stringMatching(/^ {2}lines\.6\.quantityMilli: /),
    ]);
    expect(report).toContain('Tickets sin error: 0 % (0/2)');
  });

  it('lo que queda después de los controles también cuenta: un ticket que no cierra tiene un error', async () => {
    const root = await testSet();
    const read = ai({ ...diarcoTranscript, total: '77.582,15' });
    const report = await compareTickets({ ...options(root, read.fetch), live: true });
    expect(report.slice(0, 4)).toEqual([
      expect.stringMatching(new RegExp(`^${ticket}/full: 35/36 datos · 0 sin leer · `)),
      '  totalCents: se esperaba 7708215, se leyó 7758215',
      '  after.isBalanced: se esperaba true, se leyó false',
      '  after.flags: se esperaba [], se leyó ["totalCents not-balanced"]',
    ]);
    expect(report).toContain('Tickets sin error: 0 % (0/2)');
  });

  it('una entrada sin grabación para ese modelo falla sin llamar a la IA', async () => {
    const root = await testSet();
    const report = await compareTickets({
      ...options(root, ai({}).fetch),
      model: 'claude-sonnet-5-5',
      live: false,
    });
    expect(report).toEqual([
      expect.stringMatching(
        new RegExp(`^${ticket}/full: falló \\(invalid\\) · \\d+ ms · US\\$ 0,000$`),
      ),
      expect.stringMatching(new RegExp(`^${ticket}/top\\+bottom: falló \\(invalid\\)`)),
      '',
      'Datos acertados: 0 % (0/0), 0 sin leer',
      'Tickets sin error: 0 % (0/2)',
      expect.stringMatching(/^Tiempo máximo: \d+ ms · Costo total: US\$ 0,000$/),
    ]);
  });
});
