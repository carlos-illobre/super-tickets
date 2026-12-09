// Guardar compras en las pruebas del servidor (diseño de purchases): entrar y guardar directo con la
// fachada, como lo hace receipt-upload, y pedir lo guardado por la API.
import type { ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import { toReadPurchase } from '../modules/receipt-reader/convert.ts';
import { wireModules } from '../modules.ts';
import { scriptedReader } from './reader.ts';
import { diarcoTranscript } from './receipts.ts';
import { testServer } from './server.ts';
import { signInWithGoogle, testGoogle } from './sign-in.ts';

// El ticket de Diarco Barrio ya convertido: cierra, con 6 renglones y 5 ítems.
export const diarcoRead = (): ReadPurchase => toReadPurchase(diarcoTranscript);

export async function purchasesServer() {
  const wired = wireModules({
    receiptReader: scriptedReader().reader,
    signIn: { googleKeys: testGoogle.keys },
  });
  const server = await testServer(wired.modules);
  const { cookie } = await signInWithGoogle(server);
  const save = (read: ReadPurchase, copies: Uint8Array[] = []) =>
    wired.purchases.save({ read, readingId: null, copies, storeId: null, replaces: null });
  const get = async (path: string) => server.request(path, { headers: { Cookie: cookie } });
  // Corregir o borrar por la API, con sesión.
  const send = async (method: 'PATCH' | 'DELETE', path: string, body: unknown) =>
    server.request(path, { method, body: JSON.stringify(body), headers: { Cookie: cookie } });
  return { server, purchases: wired.purchases, save, get, send, cookie };
}
