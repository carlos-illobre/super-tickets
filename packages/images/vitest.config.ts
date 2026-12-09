// Las pruebas del paquete, en Node: sharp y poppler de verdad.
import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'images', include: ['src/**/*.test.ts'], testTimeout: 30_000 },
});
