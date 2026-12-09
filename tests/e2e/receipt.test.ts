// Sacar el ticket y leerlo de punta a punta (E3 · ADR-006): en el celular, con la cámara simulada de
// Chrome, que filma la foto del ticket de Diarco del juego de prueba; la aplicación armada y el
// servidor de verdad, que lee con la IA simulada (las respuestas grabadas de ese ticket,
// src/server/testing/e2e.ts). Después, lo que costó la lectura.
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

test('receipt-upload-E04: saca la foto, vuelve a Inicio, se lee y queda para revisar; la lectura figura con su costo', async ({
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

  const pending = page.getByRole('region', { name: 'Tickets en curso' });
  await expect(page.getByRole('main', { name: 'Inicio' })).toBeVisible();
  const card = pending.getByRole('listitem', { name: 'Para revisar' });
  await expect(card).toContainText('Diarco Barrio · $ 77.082,15');
  await expect(card).toContainText('Cargado recién · 1 foto');

  await page.getByRole('navigation', { name: 'Menú' }).getByRole('button', { name: 'Más' }).click();
  await page.getByRole('button', { name: /^Configuración/ }).click();
  await page.getByRole('button', { name: /1 lectura con la IA/ }).click();
  await expect(page.getByRole('main', { name: 'Lo que cuesta leer tickets' })).toBeVisible();
  await expect(page.locator('.reading')).toHaveCount(1);
  await expect(page.locator('.reading')).toContainText('Para revisar');
  await expect(page.locator('.reading')).toContainText('IA · 1 imagen');
});
