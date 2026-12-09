// Los módulos del servidor, en el orden en que migran y se registran (arquitectura, «El código»).
// Cada uno se suma en la tarea que lo construye. Las opciones cambian lo de afuera por dobles de
// prueba (las llaves de Google).
import { appModule } from './modules/app/index.ts';
import { type SignInOptions, signInModule } from './modules/sign-in/index.ts';
import type { ServerModule } from './platform/modules.ts';

export type ModulesOptions = { signIn?: SignInOptions };

export const createModules = (options: ModulesOptions = {}): ServerModule[] => [
  signInModule(options.signIn),
  appModule(),
];
