// Productos y Comercios de punta a punta (E9, E10 · ADR-006), con lo que dejaron guardado las pruebas de
// receipt.test.ts: la compra de Diarco de $ 77.082,15. Van en el mismo archivo de pruebas, en orden y
// con el mismo servidor, por eso se definen acá y las llama receipt.test.ts al final.
import { expect, test } from '@playwright/test';
import { prepare, signIn } from './browser.ts';

export function productsAndStores() {
  test('products-E12, E14, E07, purchases R3.3: Productos busca la leche, muestra su precio y se le cambia el nombre, que se ve en su compra', async ({
    context,
    page,
  }) => {
    await prepare(context);
    await signIn(page);
    await page
      .getByRole('navigation', { name: 'Menú' })
      .getByRole('button', { name: 'Productos' })
      .click();
    const products = page.getByRole('main', { name: 'Productos' });
    await expect(products.locator('.list .row')).toHaveCount(5);
    // products-E12: «lech ser» encuentra la leche.
    await products.getByRole('searchbox', { name: 'Buscar' }).fill('lech ser');
    await expect(products.locator('.list .row')).toHaveCount(1);
    await products.locator('.list .row').click();

    // products-E14: el precio del mes y, comprada en un solo mes, que no hay con qué comparar.
    const product = page.getByRole('main', { name: 'Producto' });
    await expect(product.locator('.readout b')).toHaveText('$ 2.597,87');
    await expect(product.locator('.readout .small')).toHaveText('Diciembre 2026 · por un.');
    await expect(product.locator('.delta')).toHaveText(
      'Se compró en un solo mes: todavía no hay con qué comparar.',
    );

    // products-E07: el nombre nuevo, con «Deshacer».
    await product.getByRole('button', { name: /^Nombre/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Nombre del producto' });
    await sheet.getByLabel('Cómo querés verlo').fill('Leche entera Serenísima 1 L');
    await sheet.getByRole('button', { name: 'Listo' }).click();
    await expect(product.locator('.facts .kv').first()).toContainText(
      'Leche entera Serenísima 1 L',
    );
    await expect(page.getByRole('status').getByRole('button', { name: 'Deshacer' })).toBeVisible();

    // Su compra muestra el nombre nuevo, y tocarlo vuelve al producto (04 · R3.3).
    await product.locator('.list.bought .row').click();
    const purchase = page.getByRole('main', { name: 'Compra' });
    await purchase.getByRole('button', { name: 'Leche entera Serenísima 1 L' }).click();
    await expect(product.locator('.facts .kv').first()).toContainText(
      'Leche entera Serenísima 1 L',
    );
  });
}
