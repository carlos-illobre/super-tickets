// Lo que usan las pruebas de quien usa el paquete: arrancar cada PGlite desde la plantilla que
// dejó template.ts (se llama en el setupFiles del proyecto de pruebas).
import { readFileSync } from 'node:fs';
import { inject } from 'vitest';
import { useMemoryTemplate } from '../db.ts';

export const useTemplate = (): void =>
  useMemoryTemplate(new Blob([readFileSync(inject('pgliteTemplate'))]));
