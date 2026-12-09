// La fachada del lector de tickets (diseño de receipt-reader; ADR-009): lee con el lector elegido y
// registra cada lectura (reading.ts), y dice lo que cuestan (costs.ts). No tiene rutas: lo usan
// receipt-upload y settings por esta fachada.
import type { Kysely } from 'kysely';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import { createCosts, type ReadingCosts } from './costs.ts';
import type { ReceiptReader } from './reader.ts';
import { createReading, type ReceiptReading } from './reading.ts';
import { receiptReaderSchema } from './schema.ts';
import type { DB } from './tables.generated.ts';

export type { ReadingCosts } from './costs.ts';
export type {
  ReaderFailure,
  ReaderResult,
  ReaderStep,
  ReceiptInput,
  ReceiptReader,
} from './reader.ts';
export type { ReadingOutcome, ReadRequest, ReceiptReading } from './reading.ts';

export type ReceiptReaderOptions = {
  reader: ReceiptReader;
  // Una lectura que tarda más se da por fallida (02 · R5.3): 2 minutos.
  limitMs?: number;
};

// El módulo y su fachada. La fachada se puede pasar a otro módulo antes de registrar; se usa recién
// cuando la plataforma está armada.
export function receiptReaderModule({ reader, limitMs = 120_000 }: ReceiptReaderOptions) {
  let registered: (ReceiptReading & ReadingCosts) | undefined;
  const ready = () => registered as ReceiptReading & ReadingCosts;
  const reading: ReceiptReading & ReadingCosts = {
    read: (input, request) => ready().read(input, request),
    setEnding: (readingId, ending, purchaseId) => ready().setEnding(readingId, ending, purchaseId),
    monthCosts: (month) => ready().monthCosts(month),
    monthlyTotals: () => ready().monthlyTotals(),
  };
  const module: ServerModule = {
    name: 'receipt-reader',
    schema: receiptReaderSchema,
    register(platform: Platform) {
      registered = {
        ...createReading(platform, reader, limitMs),
        ...createCosts(platform.db as Kysely<DB>),
      };
    },
  };
  return { module, reading };
}
