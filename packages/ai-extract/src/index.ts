// Mandar imágenes, un PDF o un texto a la IA con un esquema de salida (ver el README).
export { checkKey, type KeyCheck, type KeyCheckOptions, type KeyProblem } from './check.ts';
export { type ModelPrice, type PriceTable, type Rates, responseCost, usageCost } from './cost.ts';
export {
  createExtractor,
  type Extraction,
  type Extractor,
  type ExtractorOptions,
  type ExtractRequest,
  fallbackBeta,
  type Part,
} from './extractor.ts';
export type { ExtractFailure } from './failures.ts';
export { createKeyWatcher, type KeyWatcher } from './keys.ts';
export {
  type Recording,
  recordingFetch,
  replayFetch,
  requestHash,
  requestText,
} from './recordings.ts';
