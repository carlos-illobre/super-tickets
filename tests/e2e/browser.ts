// El navegador de las pruebas de punta a punta (ADR-006): las cabeceras del Caddy de verdad
// (deploy/Caddyfile), un Google de prueba en lugar del script de Google y la cuenta que elige la
// persona, cuyo pase firma el servidor de las pruebas (src/server/testing/e2e.ts). Cada prueba llega
// desde su propia dirección (X-Real-IP, que el servidor le cree al proxy), así los topes de intentos
// por dirección no se mezclan entre pruebas. El reloj del navegador arranca en `e2eNow`, como el del
// servidor.
import { readFileSync } from 'node:fs';
import { type BrowserContext, expect, type Page } from '@playwright/test';
import { e2eNow } from './now.ts';

const caddyfile = readFileSync(new URL('../../deploy/Caddyfile', import.meta.url), 'utf8');
export const pagePolicy = /Content-Security-Policy "(default-src 'self'[^"]*)"/.exec(
  caddyfile,
)?.[1];
const googlePolicy = /Content-Security-Policy "(default-src 'none'; script-src[^"]*)"/.exec(
  caddyfile,
)?.[1];

// El script de Google de prueba: un botón que, al tocarlo, pide el pase de la cuenta elegida.
const fakeGoogle = `
window.google = { accounts: { id: {
  initialize(options) { window.googleOptions = options; },
  disableAutoSelect() {},
  renderButton(element) {
    const button = document.createElement('button');
    button.textContent = 'Continuar con Google';
    button.addEventListener('click', async () => {
      const credential = await window.googleCredential(window.googleOptions.nonce);
      window.googleOptions.callback({ credential });
    });
    element.replaceChildren(button);
  },
} } };`;

let lastAddress = 0;

export async function prepare(context: BrowserContext, email = 'carlos@example.com') {
  expect(pagePolicy).toBeDefined();
  expect(googlePolicy).toBeDefined();
  lastAddress += 1;
  await context.clock.install({ time: new Date(e2eNow) });
  await context.setExtraHTTPHeaders({ 'X-Real-IP': `10.0.${process.pid % 250}.${lastAddress}` });
  await context.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: fakeGoogle }),
  );
  // La política va en las páginas; lo demás pasa tal cual. Una página que se cierra a mitad de un
  // pedido (al terminar la prueba) no es un error.
  await context.route(/^http:\/\/(localhost|127\.0\.0\.1):4173\//, async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const google = new URL(route.request().url()).pathname === '/google-button.html';
    const policy = (google ? googlePolicy : pagePolicy) as string;
    await route
      .fetch()
      .then((response) =>
        route.fulfill({
          response,
          headers: { ...response.headers(), 'content-security-policy': policy },
        }),
      )
      .catch(() => undefined);
  });
  await context.exposeFunction('googleCredential', async (nonce: string) => {
    const url = `http://127.0.0.1:3001/credential?email=${encodeURIComponent(email)}&nonce=${nonce}`;
    return (await fetch(url)).text();
  });
}

export const googleButton = (page: Page) =>
  page.frameLocator('iframe[title="Entrar con Google"]').getByRole('button', {
    name: 'Continuar con Google',
  });

// Entra con Google y espera Inicio.
export async function signIn(page: Page) {
  await page.goto('/');
  await googleButton(page).click();
  await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();
}
