// Las pruebas unitarias y su cobertura del 100 % de líneas y ramas (ADR-006), en tres proyectos: el
// servidor, lo compartido y las herramientas en Node; la aplicación en un navegador simulado
// (src/app/vitest.config.ts); y cada paquete de packages/ con lo suyo.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'node',
          include: ['tools/**/*.test.ts', 'src/server/**/*.test.ts', 'src/shared/**/*.test.ts'],
          // Una base PGlite por archivo de pruebas, copiada de una plantilla que se arma una vez al
          // empezar (packages/storage).
          globalSetup: ['packages/storage/src/testing/template.ts'],
          setupFiles: ['src/server/testing/setup.ts'],
          hookTimeout: 30_000,
          testTimeout: 30_000,
        },
      },
      'src/app',
      'packages/*',
    ],
    coverage: {
      provider: 'v8',
      include: ['tools/**/*.ts', 'src/**/*.{ts,tsx}', 'packages/*/src/**/*.ts'],
      // La lista corta de ADR-006: solo los archivos que arrancan algo o hablan con el sistema, cada
      // uno con su porqué; su lógica está en otro archivo, con pruebas. pnpm check controla que cada
      // archivo nombrado exista y diga por qué (packages/checks).
      exclude: [
        // Solo arranca el servidor: lee el .env, arma la plataforma con app.ts (que se prueba) y escucha.
        'src/server/main.ts',
        // Solo monta la aplicación en la página.
        'src/app/main.ts',
        // El service worker: lo corre el navegador, no happy-dom. Lo que decide está en
        // packages/app-kit/src/service-worker, con pruebas.
        'src/app/sw.ts',
        // Solo arranca el marco del botón de Google; lo que hace está en packages/sign-in, con pruebas.
        'src/app/google-button.ts',
        // Solo arranca el servidor de las pruebas de punta a punta, con un Google de prueba.
        'src/server/testing/e2e.ts',
        // Solo habla con la cámara (getUserMedia, ImageCapture) y el canvas. Leer el QR, el tamaño y
        // el orden de las partes se prueban aparte.
        'packages/camera/src/device.ts',
        // La entrada del contenedor images: solo llama a sharp y poppler. Lo que decide (formatos,
        // topes, calidad) se prueba aparte.
        'packages/images/src/worker-entry.ts',
        // Solo lee los argumentos de pnpm receipts:record y receipts:compare y escribe el informe; los
        // comandos están en commands.ts, con pruebas.
        'src/server/tools/receipts/cli.ts',
        // Solo elige el control de pnpm check y sale con su resultado; los controles se prueban.
        'tools/cli.ts',
        '**/*.config.ts',
        '**/*.test.{ts,tsx}',
        '**/*.d.ts',
      ],
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
    },
  },
});
