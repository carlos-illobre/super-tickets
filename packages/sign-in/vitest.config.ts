// Las pruebas del paquete, en Node; las de la entrada del navegador dicen arriba que van en uno
// simulado.
import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'sign-in', include: ['src/**/*.test.ts'] },
});
