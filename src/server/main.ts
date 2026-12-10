// Arranca el servidor con el .env y escucha. Queda fuera de la cobertura (ADR-006): lo que arma se
// prueba en app.ts. Al recibir SIGTERM (un despliegue) deja de atender pedidos nuevos y espera las
// lecturas en curso antes de salir (ADR-003). Conecta el lector de tickets con IA (ADR-010) y
// arranca las tareas de cada minuto. Si el .env configura el buzón, conecta el de Gmail (ADR-013) y lo
// corta al apagar.
import { checkKey } from '@carlos-illobre/ai-extract';
import { checkMailbox, imapConnection } from '@carlos-illobre/mail-in';
import { serve } from '@hono/node-server';
import { createImapMailbox } from './adapters/mailbox/imap/index.ts';
import { createClaudeReader } from './adapters/receipt-readers/claude/index.ts';
import { prices } from './adapters/receipt-readers/claude/prices.ts';
import { createServer } from './app.ts';
import { createModules } from './modules.ts';
import { mailboxOf, readConfig } from './platform/config.ts';

const config = readConfig(process.env);
const receiptReader = createClaudeReader({
  apiKey: config.ANTHROPIC_API_KEY,
  model: config.RECEIPT_READER_MODEL,
});
const account = mailboxOf(config);
const imap = account === null ? undefined : createImapMailbox(account);
const modules = createModules({
  receiptReader,
  services: {
    aiModels: Object.keys(prices),
    checks: {
      ai: (input) => checkKey(input),
      mail: (account) => checkMailbox(imapConnection(account)),
    },
  },
  ...(imap === undefined ? {} : { mail: { mailbox: imap.mailbox } }),
});
const { http, close, jobs } = await createServer(config, modules);
jobs.start();
// En IPv4: así la conexión del Caddy llega con su dirección tal cual (TRUSTED_PROXY).
const server = serve({ fetch: http.fetch, port: config.PORT, hostname: '0.0.0.0' });

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    server.close();
    void Promise.resolve(imap?.stop())
      .then(() => close())
      .then(() => process.exit(0));
  });
}
