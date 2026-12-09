// Las pruebas del paquete, en Node.
import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'audit', environment: 'node', include: ['src/**/*.test.ts'] },
});
