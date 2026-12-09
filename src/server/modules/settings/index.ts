// La fachada del módulo settings del servidor (diseño de settings). Por ahora, sin tablas: lo que
// cuesta leer tickets (08 · R3), que lee por su puerto `ReadingCosts` y modules.ts conecta con la
// fachada de receipt-reader (así no se cierra un ciclo; arquitectura, «Los módulos»). La tolerancia
// y el lector elegido llegan con sus tareas.
import type { ServerModule } from '../../platform/modules.ts';
import type { ReadingCosts } from './ports.ts';
import { addCostsRoute } from './routes.ts';

export type { ReadingCosts } from './ports.ts';

export const settingsModule = (costs: ReadingCosts): ServerModule => ({
  name: 'settings',
  register: (platform) => addCostsRoute(platform, costs),
});
