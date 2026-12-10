// Cargar tickets en las pruebas del servidor (diseño de receipt-upload): entrar, reservar un ticket,
// mandar sus partes como las manda la aplicación y mirar los tickets en curso. El lector es uno
// armado (reader.ts) que la prueba prepara.
import { plain } from '@carlos-illobre/images/testing';
import type { PendingReceipt } from '@super-tickets/shared/contracts/receipt-upload';
import type { ModulesOptions } from '../modules.ts';
import { scriptedReader } from './reader.ts';
import { testConfig } from './server.ts';
import { signInServer, signInWithGoogle } from './sign-in.ts';

const path = '/api/receipt-upload/receipts';

// Una foto JPEG de la cámara, de un color distinto según `seed`, así cada una tiene su huella.
export const photo = async (seed = 0) =>
  new Uint8Array(
    await plain(60 + seed, 80)
      .jpeg()
      .toBuffer(),
  );

export async function uploadServer(
  outside: Parameters<typeof signInServer>[1] = {},
  options: Partial<ModulesOptions> = {},
) {
  const script = scriptedReader();
  const server = await signInServer({ receiptReader: script.reader, ...options }, outside);
  const { cookie } = await signInWithGoogle(server);
  const json = (method: string, url: string, body?: unknown) =>
    server.request(url, {
      method,
      headers: { Cookie: cookie },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const sendPart = (id: string, position: number, bytes: Uint8Array) =>
    server.request(`${path}/${id}/parts/${position}`, {
      method: 'PUT',
      headers: {
        Cookie: cookie,
        Origin: testConfig.PUBLIC_ORIGIN,
        'Content-Type': 'application/octet-stream',
      },
      body: bytes as BodyInit,
    });
  async function reserve(partCount: number, qrText: string | null = null) {
    const response = await json('POST', path, { partCount, qrText });
    return ((await response.json()) as { id: string }).id;
  }
  async function pending(): Promise<PendingReceipt[]> {
    const home = await (await json('GET', '/api/home')).json();
    return (home as { pending: { receipts: PendingReceipt[] } }).pending.receipts;
  }
  return {
    server,
    script,
    cookie,
    json,
    reserve,
    sendPart,
    pending,
    retry: (id: string) => json('POST', `${path}/${id}/retry`),
    retake: (id: string, partCount: number, qrText: string | null = null) =>
      json('PUT', `${path}/${id}/parts`, { partCount, qrText }),
    discard: (id: string) => json('DELETE', `${path}/${id}`),
  };
}

export type UploadServer = Awaited<ReturnType<typeof uploadServer>>;
