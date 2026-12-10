// Abrir la revisión de un ticket en las pruebas de la aplicación: Inicio con el ticket para revisar,
// tocar su tarjeta y esperar la pantalla; el servidor de prueba guarda cada borrador y suma la versión.
import type { ReviewResponse } from '@super-tickets/shared/contracts/receipt-upload';
import { screen, waitFor } from '@testing-library/preact';
import { expect } from 'vitest';
import { pendingKit } from '../views/standard/receipt-upload/pending-kit.ts';
import { reviewKit } from '../views/standard/receipt-upload/review-kit.ts';
import { openSignedIn } from './open.ts';
import { homeWith, receipt, reviewTicket } from './receipts.ts';
import { fakeServer, type Route } from './server.ts';

export const reviewPath = '/api/receipt-upload/receipts/r1';
const path = reviewPath;
const card = receipt({ state: 'to-review', reason: { code: 'not-balanced', cents: 125_000 } });

// Inicio con el ticket para revisar; tocar su tarjeta abre la revisión.
export async function openReview(ticket: Route = [200, reviewTicket()], routes = {}) {
  const server = fakeServer({
    'GET /api/home': [200, homeWith([card])],
    [`GET ${path}`]: ticket,
    [`PUT ${path}/draft`]: (body) => [200, { version: (body as { version: number }).version + 1 }],
    ...routes,
  });
  await openSignedIn();
  await waitFor(() => expect(pendingKit.titles()).toHaveLength(1));
  await pendingKit.open();
  await screen.findByRole('main', { name: 'Revisar ticket' });
  return server;
}

export const ready = () => waitFor(() => expect(reviewKit.title()).toBeTruthy());

// Lo que se guardó en el borrador con el último cambio.
export const lastDraft = (server: ReturnType<typeof fakeServer>) =>
  (server.calls.filter((call) => call.route === `PUT ${path}/draft`).at(-1)?.body as {
    draft: ReviewResponse['draft'];
    version: number;
  }) ?? null;
