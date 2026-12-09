// Los eventos que publica purchases dentro de la transacción de guardar (arquitectura, «Los
// eventos»): los escucha receipt-reader para decir cómo terminó cada lectura (08 · R3.2).
export type PurchaseEvents = {
  'purchase-saved': { purchaseId: string; readingId: string | null };
};
