// Un lector de tickets armado para las pruebas: cada lectura hace lo que la prueba le deja
// preparado (devolver una transcripción, informar pasos, esperar o fallar). Sin nada preparado, la
// lectura falla en la prueba: así no pasa una lectura que nadie esperaba.
import type {
  ReaderResult,
  ReaderStep,
  ReceiptInput,
  ReceiptReader,
} from '../modules/receipt-reader/index.ts';

export type Script = (
  input: ReceiptInput,
  options: { signal: AbortSignal; onStep: (step: ReaderStep) => void },
) => Promise<ReaderResult>;

export function scriptedReader({ reportsSteps = true } = {}) {
  const scripts: Script[] = [];
  const inputs: ReceiptInput[] = [];
  const reader: ReceiptReader = {
    id: 'ai',
    reportsSteps,
    read(input, options) {
      inputs.push(input);
      const script = scripts.shift();
      if (script === undefined) throw new Error('Una lectura que la prueba no preparó');
      return script(input, options);
    },
  };
  return {
    reader,
    inputs,
    // La próxima lectura corre este guion.
    next(script: Script) {
      scripts.push(script);
    },
    // La próxima lectura devuelve esto.
    answer(result: ReaderResult) {
      scripts.push(async () => result);
    },
  };
}
