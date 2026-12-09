// La fachada del lector de tickets (diseño de receipt-reader; ADR-009): lee con el lector elegido y
// registra cada lectura (reading.ts). No tiene rutas: lo usa receipt-upload por esta fachada.
import type { Platform, ServerModule } from '../../platform/modules.ts';
import type { ReceiptReader } from './reader.ts';
import { createReading, type ReceiptReading } from './reading.ts';
import { receiptReaderSchema } from './schema.ts';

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
  let registered: ReceiptReading | undefined;
  const ready = () => registered as ReceiptReading;
  const reading: ReceiptReading = {
    read: (input, request) => ready().read(input, request),
    setEnding: (readingId, ending, purchaseId) => ready().setEnding(readingId, ending, purchaseId),
  };
  const module: ServerModule = {
    name: 'receipt-reader',
    schema: receiptReaderSchema,
    register(platform: Platform) {
      registered = createReading(platform, reader, limitMs);
    },
  };
  return { module, reading };
}
