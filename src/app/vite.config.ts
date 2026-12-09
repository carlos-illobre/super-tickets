// Arma la aplicación (ADR-005): Preact con Vite. El service worker se arma aparte, como /sw.js: su
// dirección no puede cambiar con cada versión. El script del tema de antes de pintar (ADR-014) sale de
// @carlos-illobre/theme como un archivo con su huella en el nombre, que la página nombra en el <head>.
// En desarrollo, /api va al servidor local.
import { bootScript } from '@carlos-illobre/theme/boot';
import preact from '@preact/preset-vite';
import { defineConfig, type Plugin } from 'vite';
import { themeOptions } from './platform/theme-options.ts';

const bootPath = '/theme-boot.js';

function themeBoot(): Plugin {
  const source = bootScript(themeOptions);
  let fileName = '';
  return {
    name: 'supermercado-theme-boot',
    buildStart() {
      if (this.environment.config.command === 'build')
        fileName = this.getFileName(
          this.emitFile({ type: 'asset', name: 'theme-boot.js', source }),
        );
    },
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        fileName ? html.replace(`src="${bootPath}"`, `src="/${fileName}"`) : html,
    },
    configureServer(server) {
      server.middlewares.use(bootPath, (_, response) => {
        response.setHeader('Content-Type', 'text/javascript');
        response.end(source);
      });
    },
  };
}

export default defineConfig({
  plugins: [preact(), themeBoot()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    target: 'es2022',
    rollupOptions: {
      input: { main: 'index.html', sw: 'sw.ts' },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
