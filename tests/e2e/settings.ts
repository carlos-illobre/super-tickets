// Configuración de punta a punta (E12 · ADR-006), al final de receipt.test.ts, con el mismo
// servidor: la tolerancia se cambia y «Deshacer» la vuelve, la dirección de los tickets por mail se
// copia y el tema pasa a oscuro desde acá. Los servicios (E14 · ADR-018) se prueban con las pruebas
// de mentira del servidor y se guardan con la confirmación de Google, porque el navegador no tiene
// la huella.
import { expect, test } from '@playwright/test';
import { prepare, signIn } from './browser.ts';

export function settings() {
  test('settings-E03, E08, E12: la tolerancia con «Deshacer», «Copiar» la dirección de los mails y el tema oscuro', async ({
    context,
    page,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await prepare(context);
    await signIn(page);
    await page
      .getByRole('navigation', { name: 'Menú' })
      .getByRole('button', { name: 'Más' })
      .click();
    await expect(page.getByRole('button', { name: /^Configuración/ })).toContainText(
      'Tolerancia, lecturas, mail y huella',
    );
    await page.getByRole('button', { name: /^Configuración/ }).click();
    const screen = page.getByRole('main', { name: 'Configuración' });

    // settings-E03: la tolerancia de $ 100 pasa a $ 200 y «Deshacer» la vuelve.
    const tolerance = screen.getByRole('button', { name: /^Tolerancia para que un ticket cierre/ });
    await expect(tolerance).toHaveText('$ 100');
    await tolerance.click();
    const sheet = page.getByRole('dialog', { name: 'Tolerancia' });
    await sheet.getByRole('textbox').fill('150.000');
    await sheet.getByRole('button', { name: 'Listo' }).click();
    await expect(sheet.getByRole('alert')).toHaveText('La tolerancia va de $ 0 a $ 100.000');
    await sheet.getByRole('textbox').fill('200');
    await sheet.getByRole('button', { name: 'Listo' }).click();
    const notice = page.getByRole('status').filter({ hasText: 'Tolerancia: $ 200' });
    await expect(notice).toBeVisible();
    await expect(tolerance).toHaveText('$ 200');
    await notice.getByRole('button', { name: 'Deshacer' }).click();
    await expect(tolerance).toHaveText('$ 100');

    // settings-E08: la dirección de los tickets por mail, copiada para pegarla en el mail.
    await expect(screen.locator('.mail-address')).toContainText('tickets@example.net');
    await screen.getByRole('button', { name: 'Copiar' }).click();
    await expect(page.getByRole('status')).toContainText('Dirección copiada');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('tickets@example.net');

    // settings-E12: el tema oscuro desde Configuración.
    await screen.locator('selector-nocturno').locator('button[role="switch"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
  services();
}

function services() {
  test('settings-E14, E15, E18: la IA se prueba, se guarda confirmando con Google y queda la terminación', async ({
    context,
    page,
  }) => {
    await prepare(context);
    await signIn(page);
    await page
      .getByRole('navigation', { name: 'Menú' })
      .getByRole('button', { name: 'Más' })
      .click();
    await page.getByRole('button', { name: /^Configuración/ }).click();
    const screen = page.getByRole('main', { name: 'Configuración' });
    const ai = screen.getByRole('button', { name: /^La IA que lee los tickets/ });
    await expect(ai).toContainText('Clave: sin configurar');
    await expect(screen.getByRole('button', { name: /^Los tickets por mail/ })).toContainText(
      'Contraseña: configurada · del servidor',
    );

    // settings-E15: una clave que no sirve se ve al probar, antes de guardar.
    await ai.click();
    const sheet = page.getByRole('dialog', { name: /^La IA que lee los tickets/ });
    const key = sheet.getByLabel('Clave de Anthropic');
    await key.fill('sk-ant-de-prueba-mala');
    await sheet.getByRole('button', { name: 'Probar' }).click();
    await expect(sheet.getByRole('status')).toContainText('No anda');

    // settings-E14: otra clave anda; settings-E18: Google confirma y se guarda.
    await key.fill('sk-ant-de-prueba-e2e-xk9Q');
    await sheet.getByRole('button', { name: 'Probar' }).click();
    await expect(sheet.getByRole('status')).toContainText('Anda');
    await sheet.getByRole('button', { name: 'Guardar' }).click();
    const confirm = page.getByRole('dialog', { name: 'Confirmá que sos vos' });
    await confirm
      .frameLocator('iframe[title="Continuar con Google"]')
      .getByRole('button', { name: 'Continuar con Google' })
      .click();
    await expect(page.getByRole('status').filter({ hasText: 'Se guardó la IA' })).toBeVisible();
    await expect(ai).toContainText('termina en …xk9Q');
    await expect(ai).toContainText('guardado en la aplicación');
    await expect(page.locator('body')).not.toContainText('sk-ant-de-prueba-e2e');
  });
}
