// Las pruebas del paquete, en un navegador simulado.
import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'theme', environment: 'happy-dom', include: ['src/**/*.test.ts'] },
});
