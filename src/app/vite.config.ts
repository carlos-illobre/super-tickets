// Arma la aplicación (ADR-005): Preact con Vite. El service worker se arma aparte, como /sw.js: su
// dirección no puede cambiar con cada versión. El script del tema de antes de pintar (ADR-014) sale de
// @carlos-illobre/theme como un archivo con su huella en el nombre, que la página nombra en el <head>.
// El botón de Google tiene su propia página (google-button.html, ADR-012). Los comentarios de las
// páginas no se mandan: pesan en el arranque (ADR-005). En desarrollo, /api va al servidor local.
import { bootScript } from '@carlos-illobre/theme/boot';
import preact from '@preact/preset-vite';
import { defineConfig, type Plugin } from 'vite';
import { themeOptions } from './platform/theme-options.ts';

const bootPath = '/theme-boot.js';

function themeBoot(): Plugin {
  const source = bootScript(themeOptions);
  let fileName = '';
  return {
    name: 'super-tickets-theme-boot',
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

// Saca los comentarios de las páginas armadas.
const withoutComments = (): Plugin => ({
  name: 'super-tickets-without-comments',
  apply: 'build',
  transformIndexHtml: { order: 'post', handler: (html) => html.replace(/<!--[\s\S]*?-->\s*/g, '') },
});

export default defineConfig({
  plugins: [preact(), themeBoot(), withoutComments()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    target: 'es2022',
    // Nada incrustado: la política de contenido no deja imágenes `data:` (los logos, 05 · R1.6).
    assetsInlineLimit: 0,
    // Los navegadores de hoy ya precargan los módulos: sin el parche, una página menos que bajar.
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: { main: 'index.html', google: 'google-button.html', sw: 'sw.ts' },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
