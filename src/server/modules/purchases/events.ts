// Los eventos que publica purchases dentro de la transacción de guardar, corregir o borrar
// (arquitectura, «Los eventos»): los escucha receipt-reader para decir cómo terminó cada lectura
// (08 · R3.2). «Compra borrada» sale también al reemplazar un repetido (03 · R5.4). «Compra
// corregida» dice los meses y los productos que tocó (04 · R4.4, R4.6).
export type PurchaseEvents = {
  'purchase-saved': { purchaseId: string; readingId: string | null };
  'purchase-deleted': { purchaseId: string };
  'purchase-changed': { purchaseId: string; months: string[]; productIds: string[] };
};
