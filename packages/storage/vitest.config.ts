// Las pruebas del paquete, en Node, con PGlite.
import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'storage',
    include: ['src/**/*.test.ts'],
    globalSetup: ['src/testing/template.ts'],
    setupFiles: ['src/testing/setup.ts'],
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
