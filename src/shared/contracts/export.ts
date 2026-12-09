// La forma de lo que sale por /api/export (diseño de export): cuántas compras e ítems va a traer la
// planilla (09 · R1.6). La planilla misma es un archivo. Lo valida la aplicación al leer la
// respuesta.
import * as z from 'zod/mini';

export const exportSummary = z.object({ purchaseCount: z.number(), itemCount: z.number() });
export type ExportSummary = z.infer<typeof exportSummary>;
