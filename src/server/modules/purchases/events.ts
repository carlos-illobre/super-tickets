// Los eventos que publica purchases dentro de la transacción de guardar (arquitectura, «Los
// eventos»): los escucha receipt-reader para decir cómo terminó cada lectura (08 · R3.2). «Compra
// borrada» sale también al reemplazar un repetido (03 · R5.4).
export type PurchaseEvents = {
  'purchase-saved': { purchaseId: string; readingId: string | null };
  'purchase-deleted': { purchaseId: string };
};
