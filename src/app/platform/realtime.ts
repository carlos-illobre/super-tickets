// El canal en tiempo real de la aplicación (ADR-017): uno solo por pestaña, abierto solo mientras
// algo lo pide, con la pestaña a la vista y con red. Si el servidor dice que la sesión se cerró, se
// muestra la entrada, como con cualquier pedido.
import { createRealtime } from '@carlos-illobre/realtime/browser';
import { contractHeader, contractVersion } from '@super-tickets/shared/contracts';
import { api } from './api.ts';

export const realtime = createRealtime({
  path: '/api/realtime',
  headers: () => ({ [contractHeader]: String(contractVersion) }),
  onRefused: (status) => {
    if (status === 401) api.sessionClosed.set(true);
  },
});
