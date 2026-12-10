// Sacar el ticket, leerlo y guardarlo, de punta a punta (E3 a E6 · ADR-006): en el celular, con
// la cámara simulada de Chrome, que filma la foto del ticket de Diarco del juego de prueba; la
// aplicación armada y el servidor de verdad, que lee con la IA simulada (las respuestas grabadas de
// ese ticket, src/server/testing/e2e.ts). Las pruebas van en orden y comparten el servidor.
// Primero, la IA lee otro total y el ticket no cierra: queda para revisar, se corrige el número
// (si no, el de la prueba siguiente sería su repetido) y se guarda desde la revisión. Después cierra
// y se guarda solo: el aviso «Guardada…», su detalle con la copia chica y lo que
// costó la lectura, que abre la compra. Al final, el mismo ticket otra vez queda «Repetido» (E6) y
// «Reemplazar» guarda el nuevo en lugar del anterior. Después, Compras (E7): el mes con las dos,
// corregir el total de la que no cierra con «Deshacer» y borrarla. Y Gastos (E8): desde Inicio, el
// mes con lo que queda y sus compras. Y Productos (E9): buscar la leche, su evolución, cambiarle el
// nombre con «Deshacer» a mano, y de su compra al producto otra vez. Al final, los tickets por mail
// (E11), Configuración (E12) y Exportar (E13).
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import sharp from 'sharp';
import { prepare, signIn } from './browser.ts';
import { exportSpreadsheet } from './export.ts';
import { mailTickets } from './mail.ts';
import { productsAndStores } from './products-and-stores.ts';
import { settings } from './settings.ts';

const executablePath = process.env.PLAYWRIGHT_CHROMIUM;
// Chrome filma un MJPEG, y una foto JPEG sola ya lo es, de un cuadro. Achicada como la de un celular:
// la cámara simulada de Chrome no prende con una de 16 megapíxeles.
const photo = fileURLToPath(
  new URL('../receipts/diarco-barrio-2026-12-06/full.jpg', import.meta.url),
);
const video = join(mkdtempSync(join(tmpdir(), 'super-tickets-e2e-')), 'diarco.mjpeg');
await sharp(photo).resize({ width: 960 }).jpeg({ quality: 85 }).toFile(video);

test.use({
  baseURL: 'http://localhost:4173',
  permissions: ['camera'],
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-video-capture=${video}`,
    ],
    ...(executablePath ? { executablePath } : {}),
  },
});

test.describe.configure({ mode: 'serial' });

async function takePhoto(page: Page) {
  await page.getByRole('button', { name: 'Cargar ticket' }).click();
  await expect(page.getByRole('main', { name: 'Cámara' })).toBeVisible();
  await page.getByRole('button', { name: 'Sacar la foto' }).click();
  await page.getByRole('button', { name: 'Leer ticket · 1 foto' }).click();
  await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();
}

// La IA simulada lee siempre el ticket de Diarco: la próxima lectura lee ese total
// (src/server/testing/e2e.ts).
const nextTotal = (total: string) =>
  fetch(`http://127.0.0.1:3001/next-total?total=${encodeURIComponent(total)}`);

test('receipt-upload-E16, E46, E35, E18: uno que no cierra queda para revisar; se corrige y se guarda aunque no cierre', async ({
  context,
  page,
}) => {
  await prepare(context);
  await signIn(page);
  // app-E19: la primera vez, también el mail, con «Ver cómo».
  await expect(page.getByText('También podés reenviar un ticket por mail.')).toBeVisible();
  await nextTotal('75.832,15');
  await takePhoto(page);

  // receipt-upload-E16: la tarjeta dice por qué está para revisar y se toca entera.
  const pending = page.getByRole('region', { name: 'Tickets en curso' });
  const card = pending.getByRole('button', { name: /^Para revisar/ });
  await expect(card).toBeVisible({ timeout: 30_000 });
  await card.click();

  // receipt-upload-E46: la cuenta completa arriba.
  const review = page.getByRole('main', { name: 'Revisar ticket' });
  await expect(review.locator('.acct .t')).toHaveText('No cierra por $ 1.250,00');

  // «Ver foto» trae la foto recién entonces.
  await review.getByRole('button', { name: 'Ver foto' }).click();
  const viewer = page.getByRole('dialog', { name: 'Foto del ticket' });
  await expect(viewer.getByRole('img')).toHaveJSProperty('complete', true);
  await viewer.getByRole('button', { name: 'Cerrar' }).click();

  // receipt-upload-E35: lo corregido queda guardado, con «Deshacer».
  await review.locator('.facts button').filter({ hasText: 'Comprobante' }).click();
  const sheet = page.getByRole('dialog', { name: 'Número de comprobante' });
  await sheet.getByLabel('Como figura en el ticket').fill('02809-00202600');
  await sheet.getByRole('button', { name: 'Listo' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Comprobante cambiado' })).toBeVisible();

  // receipt-upload-E18: «Guardar» guarda aunque no cierre y vuelve a Inicio con el aviso.
  await review.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Guardada:' })).toContainText(
    'Guardada: Diarco Barrio · 06/12 · $ 75.832,15 · 5 productos · No cierra por $ 1.250,00',
  );
  await expect(pending).toHaveCount(0);
});

test('receipt-upload-E07: saca la foto, vuelve a Inicio, se lee, se guarda solo y «Ver» abre la compra con su copia; la lectura figura con su costo y abre la compra', async ({
  context,
  page,
}) => {
  await prepare(context);
  await signIn(page);
  await takePhoto(page);

  // receipt-upload-E45: el aviso dice qué se guardó y sale de los tickets en curso.
  const notice = page.getByRole('status').filter({ hasText: 'Guardada:' });
  await expect(notice).toContainText(
    'Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5 productos · Las cuentas cierran',
    { timeout: 30_000 },
  );
  await expect(page.getByRole('region', { name: 'Tickets en curso' })).toHaveCount(0);

  // receipt-upload-E08, purchases-E02: «Ver» abre la compra, con sus 5 ítems y sus totales.
  await notice.getByRole('button', { name: 'Ver' }).click();
  const purchase = page.getByRole('main', { name: 'Compra' });
  await expect(purchase.getByRole('heading', { name: 'Diarco Barrio · 06/12' })).toBeVisible();
  await expect(purchase.locator('.item')).toHaveCount(5);
  await expect(purchase.locator('.item').filter({ hasText: '17637' })).toContainText('2,060 kg');
  await expect(purchase.locator('.totals')).toContainText('Ahorro−$ 12.014,86');
  await expect(purchase.locator('.totals .ln.total')).toContainText('$ 77.082,15');

  // R3.2: «Ver ticket» muestra la copia chica.
  await page.getByRole('button', { name: 'Ver ticket' }).click();
  const receipt = page.getByRole('dialog', { name: 'Ticket' });
  await expect(receipt.getByRole('img')).toHaveCount(1);
  await expect(receipt.getByRole('img')).toHaveJSProperty('complete', true);
  expect(
    await receipt.getByRole('img').evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
  await receipt.getByRole('button', { name: 'Cerrar' }).click();

  // settings-E07: la lectura dice su compra y la abre (la de la prueba anterior es la otra).
  await page.getByRole('navigation', { name: 'Menú' }).getByRole('button', { name: 'Más' }).click();
  await page.getByRole('button', { name: /^Configuración/ }).click();
  await page.getByRole('button', { name: /2 lecturas con la IA/ }).click();
  await expect(page.getByRole('main', { name: 'Lo que cuesta leer tickets' })).toBeVisible();
  await expect(page.locator('.reading')).toHaveCount(2);
  const reading = page.locator('.reading').first();
  await expect(reading).toContainText('Diarco Barrio · $ 77.082,15');
  await expect(reading).toContainText('IA · 1 imagen');
  await reading.click();
  await expect(purchase.getByRole('heading', { name: 'Diarco Barrio · 06/12' })).toBeVisible();
});

test('receipt-upload-E24, E48, E25: el mismo ticket otra vez queda «Repetido»; «Reemplazar» guarda el nuevo en lugar del anterior', async ({
  context,
  page,
}) => {
  await prepare(context);
  await signIn(page);
  await takePhoto(page);

  // receipt-upload-E24: la tarjeta dice de qué compra guardada es repetido.
  const pending = page.getByRole('region', { name: 'Tickets en curso' });
  const card = pending.getByRole('button', { name: /^Repetido: Diarco Barrio · 06\/12/ });
  await expect(card).toBeVisible({ timeout: 30_000 });
  await card.click();

  // receipt-upload-E48: la compra guardada y el ticket nuevo lado a lado.
  const screen = page.getByRole('main', { name: 'Ticket repetido' });
  await expect(screen.getByRole('status')).toContainText('Ya cargaste este ticket');
  await expect(screen.locator('.vs')).toContainText('02809-00202637');

  // receipt-upload-E25: «Reemplazar» sigue con el nuevo, que se guarda solo y borra el anterior.
  await screen.getByRole('button', { name: 'Reemplazar' }).click();
  await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Guardada:' })).toContainText(
    'Guardada: Diarco Barrio · 06/12 · $ 77.082,15',
    { timeout: 30_000 },
  );
  await expect(pending).toHaveCount(0);
});

test('purchases-E05, E09, E13: Compras muestra el mes con las dos; se corrige el total con «Deshacer» y se borra una', async ({
  context,
  page,
}) => {
  await prepare(context);
  await signIn(page);
  // Compras abre en el mes en curso: las pruebas corren en diciembre de 2026 (now.ts), el mes de
  // los tickets.
  await page
    .getByRole('navigation', { name: 'Menú' })
    .getByRole('button', { name: 'Compras' })
    .click();
  const list = page.getByRole('main', { name: 'Compras' });
  await expect(list.locator('.monthnav')).toContainText('2 compras · $ 152.914,30');
  await list.locator('.list .row').filter({ hasText: '$ 75.832,15' }).click();

  // purchases-E09: corregir el total saca la marca; «Deshacer» la vuelve a poner.
  const purchase = page.getByRole('main', { name: 'Compra' });
  await expect(purchase.locator('.totals .tag')).toHaveText('no cierra por $ 1.250,00');
  await purchase.locator('.totals .ln.total').click();
  const sheet = page.getByRole('dialog', { name: 'Total' });
  await sheet.getByLabel('Lo que dice el ticket').fill('77082,15');
  await sheet.getByRole('button', { name: 'Listo' }).click();
  await expect(purchase.locator('.totals .tag')).toHaveCount(0);
  await page.getByRole('status').getByRole('button', { name: 'Deshacer' }).click();
  await expect(purchase.locator('.totals .tag')).toHaveText('no cierra por $ 1.250,00');

  // purchases-E13: «Borrar compra» pide confirmación y vuelve a la lista, con una sola.
  await purchase.getByRole('button', { name: 'Borrar compra' }).click();
  const confirm = page.getByRole('dialog', { name: /^¿Borrar la compra/ });
  await expect(confirm).toHaveAccessibleName(
    '¿Borrar la compra de Diarco Barrio del 06/12 por $ 75.832,15?',
  );
  await confirm.getByRole('button', { name: 'Borrar compra' }).click();
  await expect(list.locator('.monthnav')).toContainText('1 compra · $ 77.082,15');
});

test('app-E01, analysis-E03, E07: el gasto del mes en Inicio lleva a Gastos, y diciembre abre sus compras', async ({
  context,
  page,
}) => {
  await prepare(context);
  await signIn(page);
  // Queda la compra de $ 77.082,15 (la otra se borró en la prueba anterior).
  const home = page.getByRole('main', { name: 'Inicio' });
  await expect(home.locator('.spend .amt')).toHaveText('$ 77.082,15');
  await home.locator('.spend').click();

  const spending = page.getByRole('main', { name: 'Gastos' });
  await expect(spending.locator('.selrow')).toContainText('Diciembre 2026$ 77.082,15');
  await expect(spending.locator('.selrow small')).toHaveText(
    'En curso · 1 compra · tocá para verlas',
  );
  await expect(spending.getByText('Hace falta un mes más para comparar')).toBeVisible();
  await spending.locator('.selrow').click();

  const list = page.getByRole('main', { name: 'Compras' });
  await expect(list.locator('.monthnav')).toContainText('1 compra · $ 77.082,15');
  await list.getByRole('button', { name: 'Volver' }).click();
  await expect(spending.locator('.bars button')).toHaveCount(1);
});

// Con lo que quedó guardado: Productos y Comercios, los tickets por mail, Configuración y Exportar.
productsAndStores();
mailTickets();
settings();
exportSpreadsheet();
