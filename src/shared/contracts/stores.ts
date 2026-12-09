// La forma de lo que sale por /api/stores (diseño de stores): por ahora, la lista para elegir el
// comercio de un ticket en la revisión (05 · R1.4; 03 · R4.3). Lo valida la aplicación al leerla.
import * as z from 'zod/mini';

export const storeChoice = z.object({
  id: z.string(),
  name: z.string(),
  taxId: z.nullable(z.string()),
});
export type StoreChoice = z.infer<typeof storeChoice>;

// GET /api/stores/choices: todos los comercios, por nombre.
export const storeChoicesResponse = z.object({ stores: z.array(storeChoice) });
