// La prueba de humo (T003): la aplicación armada abre en el celular con las cabeceras del Caddy de
// verdad (deploy/Caddyfile) y el selector de día y noche cambia el tema. Aparte, que la política de
// contenido no bloquee nada: hoy bloquea los estilos en línea con que <selector-nocturno> ubica sus
// estrellas y cráteres; esa prueba está marcada como falla conocida hasta que Carlos decida cómo se
// resuelve (cambiar el componente o sumar sus estilos a la política), y avisa sola cuando se arregle.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// La política de contenido de las páginas, leída del Caddyfile: si cambia allá, la prueba la sigue.
const caddyfile = readFileSync(new URL('../../deploy/Caddyfile', import.meta.url), 'utf8');
const policy = /Content-Security-Policy "(default-src 'self'[^"]*)"/.exec(caddyfile)?.[1];

test.beforeEach(async ({ context }) => {
  expect(policy).toBeDefined();
  await context.route('**/*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'content-security-policy': policy as string },
    });
  });
});

test('abre con el tema del sistema y el selector lo cambia', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page).toHaveTitle('Supermercado');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');

  const toggle = page.getByRole('switch', { name: 'Tema oscuro' });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(toggle).not.toBeChecked();

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  expect(errors).toEqual([]);
});

test('la política de contenido no bloquea nada', async ({ page }) => {
  test.fail(true, 'el selector nocturno ubica estrellas y cráteres con estilos en línea');
  const blocked: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) blocked.push(message.text());
  });
  await page.goto('/');
  await expect(page.getByRole('switch', { name: 'Tema oscuro' })).toBeVisible();
  expect(blocked).toEqual([]);
});
