// La prueba de humo (T003): la aplicación armada abre en el celular con las cabeceras del Caddy de
// verdad (deploy/Caddyfile) y el selector de día y noche cambia el tema. Aparte, que la política de
// contenido no bloquee nada, ni en la página ni en el marco del botón de Google.
import { expect, test } from '@playwright/test';
import { prepare } from './browser.ts';

test.beforeEach(async ({ context }) => {
  await prepare(context);
});

test('abre con el tema del sistema y el selector lo cambia', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page).toHaveTitle('Super Tickets');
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
  const blocked: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) blocked.push(message.text());
  });
  await page.goto('/');
  await expect(page.getByRole('switch', { name: 'Tema oscuro' })).toBeVisible();
  expect(blocked).toEqual([]);
});
