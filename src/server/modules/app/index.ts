// La fachada del módulo app del servidor (diseño de app): sin tablas, solo lo que pinta Inicio, armado
// con las fachadas de los otros módulos a medida que existen.
import type { ServerModule } from '../../platform/modules.ts';
import type { Purchases } from '../purchases/index.ts';
import type { ReceiptUpload } from '../receipt-upload/index.ts';
import { addHomeRoute } from './routes.ts';

export const appModule = (upload: ReceiptUpload, purchases: Purchases): ServerModule => ({
  name: 'app',
  register: (platform) => addHomeRoute(platform, upload, purchases),
});
