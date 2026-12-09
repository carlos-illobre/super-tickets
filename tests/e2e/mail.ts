// Los tickets por mail de punta a punta (E11 · ADR-006), al final de receipt.test.ts, con el mismo
// servidor: su buzón de prueba recibe un mail de otra dirección, que se tira sin leerse, y uno de
// Carlos, firmado, con la foto del ticket de Diarco (con otro número, para que no sea repetido), que
// se lee y se guarda solo. Al abrir la aplicación, el aviso «Guardada…» con «Ver».
import { expect, test } from '@playwright/test';
import { prepare, signIn } from './browser.ts';

const hook = (path: string) => fetch(`http://127.0.0.1:3001${path}`);

export function mailTickets() {
  test('receipt-upload-E11, E10: un mail de otra dirección no aparece; uno de Carlos se lee y se guarda solo, y al abrir avisa «Guardada…» con «Ver»', async ({
    context,
    page,
  }) => {
    await hook(`/mail?from=${encodeURIComponent('otro@example.org')}`);
    await hook('/next-number?number=02809-00300000');
    await hook(`/mail?from=${encodeURIComponent('Carlos <carlos@example.com>')}`);
    await prepare(context);
    await signIn(page);
    const notice = page.getByRole('status').filter({ hasText: 'Guardada:' });
    await expect(notice).toContainText(
      'Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5 productos · Las cuentas cierran',
      { timeout: 30_000 },
    );
    await expect(page.getByRole('region', { name: 'Tickets en curso' })).toHaveCount(0);
    await notice.getByRole('button', { name: 'Ver' }).click();
    const purchase = page.getByRole('main', { name: 'Compra' });
    await expect(purchase.getByRole('button', { name: 'Ver ticket' })).toBeVisible();
  });
}
