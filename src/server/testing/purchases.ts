// Guardar compras en las pruebas del servidor (diseño de purchases): entrar y guardar directo con la
// fachada, como lo hace receipt-upload, y pedir lo guardado por la API.
import {
  type ChangeResult,
  changeResult,
  purchaseDetail,
} from '@super-tickets/shared/contracts/purchases';
import type { ReadPurchase } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReceiptCopy } from '../modules/purchases/index.ts';
import { toReadPurchase } from '../modules/receipt-reader/convert.ts';
import { wireModules } from '../modules.ts';
import { scriptedReader } from './reader.ts';
import { diarcoTranscript } from './receipts.ts';
import { testServer } from './server.ts';
import { testServices } from './services.ts';
import { signInWithGoogle, testGoogle } from './sign-in.ts';

// El ticket de Diarco Barrio ya convertido: cierra, con 6 renglones y 5 ítems.
export const diarcoRead = (): ReadPurchase => toReadPurchase(diarcoTranscript);

export async function purchasesServer() {
  const wired = wireModules({
    receiptReader: scriptedReader().reader,
    signIn: { googleKeys: testGoogle.keys },
    services: testServices,
  });
  const server = await testServer(wired.modules);
  const { cookie } = await signInWithGoogle(server);
  const save = (read: ReadPurchase, copies: ReceiptCopy[] = []) =>
    wired.purchases.save({ read, readingId: null, copies, storeId: null, replaces: null });
  const get = async (path: string) => server.request(path, { headers: { Cookie: cookie } });
  // Mandar por la API, con sesión: corregir, cambiar un nombre, unir o borrar.
  const send = async (method: 'POST' | 'PATCH' | 'DELETE', path: string, body: unknown) =>
    server.request(path, { method, body: JSON.stringify(body), headers: { Cookie: cookie } });
  return { server, purchases: wired.purchases, save, get, send, cookie };
}

type Tools = Awaited<ReturnType<typeof purchasesServer>>;
export type Answer = Partial<ChangeResult> & { status: number; error?: string };

// Una compra guardada para corregirla por la API: su detalle, corregir con la versión que se ve (u
// otra) y el gasto de un mes.
export function editing(tools: Tools, purchaseId: string) {
  const path = `/api/purchases/${purchaseId}`;
  const detail = async () => purchaseDetail.parse(await (await tools.get(path)).json());
  const correct = async (change: unknown, version?: number): Promise<Answer> => {
    const response = await tools.send('PATCH', path, {
      version: version ?? (await detail()).version,
      change,
    });
    return response.ok
      ? { status: response.status, ...changeResult.parse(await response.json()) }
      : { status: response.status, error: (await response.json()).error };
  };
  const monthTotal = async (month: string) =>
    (await (await tools.get(`/api/purchases?month=${month}`)).json()).totalCents;
  return { path, detail, correct, monthTotal };
}

export async function savedPurchase(read = diarcoRead()) {
  const tools = await purchasesServer();
  const { purchaseId } = (await tools.save(read)) as { purchaseId: string };
  return { ...tools, ...editing(tools, purchaseId), purchaseId };
}
