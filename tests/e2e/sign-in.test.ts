// Entrar de punta a punta (E2 · ADR-006): la aplicación armada, el servidor de verdad y un Google de
// prueba en lugar del de verdad (browser.ts). En la computadora, con Google; otra cuenta no entra; en el celular, la huella con un
// autenticador virtual de Chrome. WebAuthn no acepta una IP como dominio: va por localhost.
import { devices, expect, type Page, test } from '@playwright/test';
import { prepare } from './browser.ts';

const googleButton = (page: Page) =>
  page.frameLocator('iframe[title="Entrar con Google"]').getByRole('button', {
    name: 'Continuar con Google',
  });

test.describe.configure({ mode: 'serial' });
test.use({ baseURL: 'http://localhost:4173' });

// La computadora: con mouse y pantalla ancha (sin cambiar de navegador).
const { defaultBrowserType: _, ...computer } = devices['Desktop Chrome'];

test.describe('en la computadora', () => {
  test.use({ ...computer, baseURL: 'http://localhost:4173' });

  test('sign-in-E07: solo con Google; entra, ve Inicio y sale', async ({ context, page }) => {
    await prepare(context);
    await page.goto('/');
    await expect(page.getByRole('main', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Usar la huella' })).toHaveCount(0);
    await googleButton(page).click();
    await expect(page.getByText('Sacale una foto a tu primer ticket')).toBeVisible();
    await page
      .getByRole('navigation', { name: 'Menú' })
      .getByRole('button', { name: 'Más' })
      .click();
    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('main', { name: 'Entrar' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('main', { name: 'Entrar' })).toBeVisible();
  });

  test('sign-in-E05: otra cuenta no entra', async ({ context, page }) => {
    await prepare(context, 'otra@example.com');
    await page.goto('/');
    await googleButton(page).click();
    await expect(page.getByText('Esta cuenta no puede entrar a Supermercado')).toBeVisible();
    await expect(page.getByRole('main', { name: 'Inicio' })).toHaveCount(0);
  });
});

test.describe('en el celular', () => {
  test('sign-in-E03 y E01: después de Google habilita la huella y la próxima vez entra con ella', async ({
    context,
    page,
  }) => {
    await prepare(context);
    const cdp = await context.newCDPSession(page);
    await cdp.send('WebAuthn.enable');
    await cdp.send('WebAuthn.addVirtualAuthenticator', {
      options: {
        protocol: 'ctap2',
        transport: 'internal',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
      },
    });
    await page.goto('/');
    await googleButton(page).click();
    await expect(
      page.getByRole('heading', { name: '¿Usar la huella en este celular?' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Sí' }).click();
    await expect(page.getByText('Huella habilitada en este celular')).toBeVisible();
    await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();

    await page
      .getByRole('navigation', { name: 'Menú' })
      .getByRole('button', { name: 'Más' })
      .click();
    await page.getByRole('button', { name: /^Configuración/ }).click();
    const list = page.getByRole('list', { name: 'Celulares con la huella' });
    await expect(list.getByRole('listitem')).toHaveCount(1);
    await expect(list).toContainText('este');
  });
});
