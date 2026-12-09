// Las pruebas del paquete, en Node, con respuestas de la IA armadas en la prueba (sin red).
import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'ai-extract', include: ['src/**/*.test.ts'] },
});
