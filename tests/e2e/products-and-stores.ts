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

  test('stores-E01, E03, E17: Más → Comercios muestra Diarco Barrio con su logo, su CUIT y su sucursal; se le cambia el nombre y «Deshacer» lo vuelve', async ({
    context,
    page,
  }) => {
    await prepare(context);
    await signIn(page);
    await page
      .getByRole('navigation', { name: 'Menú' })
      .getByRole('button', { name: 'Más' })
      .click();
    await page.getByRole('button', { name: /^Comercios/ }).click();
    const stores = page.getByRole('main', { name: 'Comercios' });
    const row = stores.locator('.list .row');
    await expect(row).toHaveCount(1);
    await expect(row.locator('.main b')).toHaveText('Diarco Barrio');
    // El logo de Diarco se baja y se ve (R1.6).
    const logo = row.locator('.store-mark.logo img');
    await expect(logo).toBeVisible();
    await expect
      .poll(() => logo.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await row.click();

    const store = page.getByRole('main', { name: 'Diarco Barrio' });
    await expect(store.locator('.facts .v.num')).toHaveText('30-60737179-9');
    await expect(store.locator('.branches .row b')).toHaveText('383 · Av. San Martin 546');

    // stores-E03: «Diarco», con «Deshacer»; el logo sigue (E17).
    await store.getByRole('button', { name: /^Nombre/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Nombre del comercio' });
    await sheet.getByRole('textbox').fill('Diarco');
    await sheet.getByRole('button', { name: 'Listo' }).click();
    const renamed = page.getByRole('main', { name: 'Diarco' });
    await expect(renamed.locator('.named .name > span')).toHaveText('Diarco');
    await expect(renamed.locator('.named .store-mark.logo img')).toBeVisible();
    await page.getByRole('status').getByRole('button', { name: 'Deshacer' }).click();
    await expect(page.getByRole('main', { name: 'Diarco Barrio' })).toBeVisible();
  });
}
