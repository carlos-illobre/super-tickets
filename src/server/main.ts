// Arranca el servidor con el .env y escucha. Queda fuera de la cobertura (ADR-006): lo que arma se
// prueba en app.ts. Al recibir SIGTERM (un despliegue) deja de atender pedidos nuevos y espera las
// lecturas en curso antes de salir (ADR-003). Conecta el lector de tickets con IA (ADR-010) y
// arranca las tareas de cada minuto.
import { serve } from '@hono/node-server';
import { createClaudeReader } from './adapters/receipt-readers/claude/index.ts';
import { createServer } from './app.ts';
import { createModules } from './modules.ts';
import { readConfig } from './platform/config.ts';

const config = readConfig(process.env);
const receiptReader = createClaudeReader({
  apiKey: config.ANTHROPIC_API_KEY,
  model: config.RECEIPT_READER_MODEL,
});
const { http, close, jobs } = await createServer(config, createModules({ receiptReader }));
jobs.start();
// En IPv4: así la conexión del Caddy llega con su dirección tal cual (TRUSTED_PROXY).
const server = serve({ fetch: http.fetch, port: config.PORT, hostname: '0.0.0.0' });

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    server.close();
    void close().then(() => process.exit(0));
  });
}
