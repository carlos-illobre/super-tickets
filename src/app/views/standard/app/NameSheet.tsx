// La hoja para cambiar un nombre (maqueta 3): el título, el campo con su rótulo, el error si quedó
// vacío y «Listo». Tocar afuera la cierra sin cambiar nada.
import { type NameSheetModel, texts } from '../../../modules/app/model.ts';
import { EditSheet } from '../ui/Sheet.tsx';
import '../ui/Button.css';
import '../receipt-upload/ReviewSheet.css';

export const NameSheet = ({ sheet }: { sheet: NameSheetModel }) => (
  <EditSheet
    title={sheet.title}
    error={sheet.error}
    done={texts.done}
    close={texts.close}
    onDone={sheet.done}
    onClose={sheet.close}
  >
    <label class="f" for="name-sheet">
      {sheet.label}
    </label>
    <div class={sheet.error ? 'field bad' : 'field'}>
      <input
        class="inp"
        id="name-sheet"
        value={sheet.value}
        maxLength={sheet.maxLength}
        autoComplete="off"
        onInput={(event) => sheet.setValue(event.currentTarget.value)}
      />
    </div>
  </EditSheet>
);
