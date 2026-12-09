// Configuración de punta a punta (E12 · ADR-006), al final de receipt.test.ts, con el mismo
// servidor: la tolerancia se cambia y «Deshacer» la vuelve, la dirección de los tickets por mail se
// copia y el tema pasa a oscuro desde acá.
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
}
