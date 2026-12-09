// Las pruebas del paquete: el servidor en Node; la pestaña, en un navegador simulado (cada archivo
// lo dice arriba).
import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'realtime', include: ['src/**/*.test.ts'] },
});
