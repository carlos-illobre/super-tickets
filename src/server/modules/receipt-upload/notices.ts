// Las consultas de los avisos sin ver (diseño de receipt-upload): se guardan en la transacción de la
// compra, o cuando un ticket por mail termina sin guardarse (R3.4), y quedan hasta que la aplicación
// dice que los mostró (03 · R2.3, R2.6).
import type { Notice, SavedNotice } from '@super-tickets/shared/contracts/receipt-upload';
import type { Db } from './data.ts';
import type { ReceiptUploadNoticeKind } from './tables.generated.ts';

const notices = 'receipt_upload.notices' as const;

export async function insertNotice(db: Db, notice: SavedNotice, at: Date) {
  await db
    .insertInto(notices)
    .values({
      id: notice.id,
      kind: notice.kind,
      purchase_id: notice.purchaseId,
      summary: JSON.stringify(notice.summary),
      created_at: at,
    })
    .execute();
}

// Los avisos sin ver, el más viejo primero.
export async function unseenNotices(db: Db): Promise<Notice[]> {
  const rows = await db
    .selectFrom(notices)
    .select(['id', 'kind', 'purchase_id', 'summary'])
    .where('seen_at', 'is', null)
    .orderBy('created_at')
    .orderBy('id')
    .execute();
  return rows.map((row) =>
    row.kind === 'saved'
      ? {
          id: row.id,
          kind: row.kind,
          purchaseId: row.purchase_id as string,
          summary: row.summary as SavedNotice['summary'],
        }
      : { id: row.id, kind: row.kind },
  );
}

// El aviso de un ticket que terminó sin guardarse, si llegó por mail: la aplicación pudo estar
// cerrada (R3.4). Los de la cámara se ven en Inicio mientras se leen.
export async function noticeIfMail(
  db: Db,
  ticketId: string,
  notice: { id: string; kind: Exclude<ReceiptUploadNoticeKind, 'saved'> },
  at: Date,
) {
  await db
    .insertInto(notices)
    .columns(['id', 'kind', 'created_at'])
    .expression((eb) =>
      eb
        .selectFrom('receipt_upload.pending_receipts')
        .select([eb.val(notice.id).as('id'), eb.val(notice.kind).as('kind'), eb.val(at).as('at')])
        .where('id', '=', ticketId)
        .where('source', '=', 'mail'),
    )
    .execute();
}

export async function markSeen(db: Db, ids: readonly string[], at: Date) {
  if (ids.length === 0) return;
  await db.updateTable(notices).set({ seen_at: at }).where('id', 'in', ids).execute();
}
