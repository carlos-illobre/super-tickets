// La hoja para cambiar la tolerancia (08 · R2.1; maqueta 3, `tolerance`): qué es, el campo en pesos
// enteros con su «$», el error si queda fuera del rango y «Listo». Tocar afuera la cierra sin cambiar
// nada.
import { type ToleranceSheetModel, texts } from '../../../modules/settings/model.ts';
import { EditSheet } from '../ui/Sheet.tsx';
import '../ui/Button.css';
import '../receipt-upload/ReviewSheet.css';

export const ToleranceSheet = ({ sheet }: { sheet: ToleranceSheetModel }) => (
  <EditSheet
    title={texts.toleranceTitle}
    error={sheet.error}
    done={texts.done}
    close={texts.close}
    onDone={sheet.done}
    onClose={sheet.close}
  >
    <p class="q">{texts.toleranceNote}</p>
    <label class="f" for="tolerance-sheet">
      {texts.toleranceLabel}
    </label>
    <div class={sheet.error ? 'field bad' : 'field'}>
      <span class="pre">$</span>
      <input
        class="inp"
        id="tolerance-sheet"
        value={sheet.value}
        inputMode="numeric"
        autoComplete="off"
        onInput={(event) => sheet.setValue(event.currentTarget.value)}
      />
    </div>
  </EditSheet>
);
