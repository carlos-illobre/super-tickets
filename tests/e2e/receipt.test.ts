// Sacar el ticket, leerlo y guardarlo solo, de punta a punta (E3, E4 · ADR-006): en el celular, con
// la cámara simulada de Chrome, que filma la foto del ticket de Diarco del juego de prueba; la
// aplicación armada y el servidor de verdad, que lee con la IA simulada (las respuestas grabadas de
// ese ticket, src/server/testing/e2e.ts). Como cierra, se guarda solo: el aviso «Guardada…», su
// detalle con la copia chica y, después, lo que costó la lectura, que abre la compra.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import sharp from 'sharp';
import { prepare } from './browser.ts';

const executablePath = process.env.PLAYWRIGHT_CHROMIUM;
// Chrome filma un MJPEG, y una foto JPEG sola ya lo es, de un cuadro. Achicada como la de un celular:
// la cámara simulada de Chrome no prende con una de 16 megapíxeles.
const photo = fileURLToPath(
  new URL('../receipts/diarco-barrio-2026-12-06/full.jpg', import.meta.url),
);
const video = join(mkdtempSync(join(tmpdir(), 'supermercado-e2e-')), 'diarco.mjpeg');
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

const googleButton = (page: Page) =>
  page.frameLocator('iframe[title="Entrar con Google"]').getByRole('button', {
    name: 'Continuar con Google',
  });

test('receipt-upload-E07: saca la foto, vuelve a Inicio, se lee, se guarda solo y «Ver» abre la compra con su copia; la lectura figura con su costo y abre la compra', async ({
  context,
  page,
}) => {
  await prepare(context);
  await page.goto('/');
  await googleButton(page).click();
  await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();

  await page.getByRole('button', { name: 'Cargar ticket' }).click();
  await expect(page.getByRole('main', { name: 'Cámara' })).toBeVisible();
  await page.getByRole('button', { name: 'Sacar la foto' }).click();
  await page.getByRole('button', { name: 'Leer ticket · 1 foto' }).click();
  await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();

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
  await expect(purchase.locator('.totals')).toContainText('Total$ 77.082,15');

  // R3.2: «Ver ticket» muestra la copia chica.
  await page.getByRole('button', { name: 'Ver ticket' }).click();
  const receipt = page.getByRole('dialog', { name: 'Ticket' });
  await expect(receipt.getByRole('img')).toHaveCount(1);
  await expect(receipt.getByRole('img')).toHaveJSProperty('complete', true);
  expect(
    await receipt.getByRole('img').evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
  await receipt.getByRole('button', { name: 'Cerrar' }).click();

  // settings-E07: la lectura dice su compra y la abre.
  await page.getByRole('navigation', { name: 'Menú' }).getByRole('button', { name: 'Más' }).click();
  await page.getByRole('button', { name: /^Configuración/ }).click();
  await page.getByRole('button', { name: /1 lectura con la IA/ }).click();
  await expect(page.getByRole('main', { name: 'Lo que cuesta leer tickets' })).toBeVisible();
  const reading = page.locator('.reading');
  await expect(reading).toHaveCount(1);
  await expect(reading).toContainText('Diarco Barrio · $ 77.082,15');
  await expect(reading).toContainText('IA · 1 imagen');
  await reading.click();
  await expect(purchase.getByRole('heading', { name: 'Diarco Barrio · 06/12' })).toBeVisible();
});
