// La fachada del módulo app del servidor (diseño de app): sin tablas, solo lo que pinta Inicio, armado
// con las fachadas de los otros módulos a medida que existen.
import type { ServerModule } from '../../platform/modules.ts';
import { type AppDeps, addHomeRoute } from './routes.ts';

export type { AppDeps } from './routes.ts';

export const appModule = (deps: AppDeps): ServerModule => ({
  name: 'app',
  register: (platform) => addHomeRoute(platform, deps),
});
