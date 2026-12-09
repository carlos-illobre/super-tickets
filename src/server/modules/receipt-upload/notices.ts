// Las consultas de los avisos sin ver (diseño de receipt-upload): se guardan en la transacción de la
// compra y quedan hasta que la aplicación dice que los mostró (03 · R2.3, R2.6).
import type { Notice } from '@supermercado/shared/contracts/receipt-upload';
import type { Db } from './data.ts';

const notices = 'receipt_upload.notices' as const;

export async function insertNotice(db: Db, notice: Notice, at: Date) {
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
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    purchaseId: row.purchase_id,
    summary: row.summary as Notice['summary'],
  }));
}

export async function markSeen(db: Db, ids: readonly string[], at: Date) {
  if (ids.length === 0) return;
  await db.updateTable(notices).set({ seen_at: at }).where('id', 'in', ids).execute();
}
