// Los módulos del servidor, en el orden en que migran y se registran (arquitectura, «El código»).
// Cada uno se suma en la tarea que lo construye; el primero es sign-in (T011).
import type { ServerModule } from './platform/modules.ts';

export const createModules = (): ServerModule[] => [];
