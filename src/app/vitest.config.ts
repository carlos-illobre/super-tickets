// Las pruebas de la aplicación: como la ve y la toca la persona, en un navegador simulado (ADR-006).
import preact from '@preact/preset-vite';
import { defineProject } from 'vitest/config';

export default defineProject({
  plugins: [preact()],
  test: {
    name: 'app',
    environment: 'happy-dom',
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules/**', 'dist/**'],
    setupFiles: ['testing/setup.ts'],
  },
});
