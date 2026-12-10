// Arranca el servidor con el .env y escucha. Queda fuera de la cobertura (ADR-006): lo que arma se
// prueba en app.ts. Al recibir SIGTERM (un despliegue) deja de atender pedidos nuevos y espera las
// lecturas en curso antes de salir (ADR-003). Conecta el lector de tickets con IA (ADR-010), que
// pide la clave y el modelo a settings en cada lectura, el buzón de Gmail (ADR-013), que escucha con
// la cuenta que da settings y se corta al apagar, y cómo probar los dos (ADR-018); y arranca las
// tareas de cada minuto.
import { checkKey } from '@carlos-illobre/ai-extract';
import { checkMailbox, imapConnection } from '@carlos-illobre/mail-in';
import { serve } from '@hono/node-server';
import { createImapMailbox } from './adapters/mailbox/imap/index.ts';
import { createClaudeReader } from './adapters/receipt-readers/claude/index.ts';
import { prices } from './adapters/receipt-readers/claude/prices.ts';
import { createServer } from './app.ts';
import type { Settings } from './modules/settings/index.ts';
import { wireModules } from './modules.ts';
import { readConfig } from './platform/config.ts';

const config = readConfig(process.env);
// La fachada de settings existe recién después de armar los módulos; el lector la pide al leer.
let settings: Settings | undefined;
const receiptReader = createClaudeReader({
  credentials: () => (settings as Settings).ai(),
});
const imap = createImapMailbox();
const wired = wireModules({
  receiptReader,
  services: {
    aiModels: Object.keys(prices),
    checks: {
      ai: (input) => checkKey(input),
      mail: (account) => checkMailbox(imapConnection(account)),
    },
  },
  mail: { mailbox: imap.mailbox },
});
settings = wired.settings;
const { http, close, jobs } = await createServer(config, wired.modules);
jobs.start();
// En IPv4: así la conexión del Caddy llega con su dirección tal cual (TRUSTED_PROXY).
const server = serve({ fetch: http.fetch, port: config.PORT, hostname: '0.0.0.0' });

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    server.close();
    void imap
      .stop()
      .then(() => close())
      .then(() => process.exit(0));
  });
}
