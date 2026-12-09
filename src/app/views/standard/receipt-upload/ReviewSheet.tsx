// La hoja para corregir un dato, un renglón entero o un descuento de la revisión (03 · R4.3; maqueta
// 3, decisión 3): sube desde abajo con los campos, el error si lo escrito no se entiende, «Listo» y,
// en uno que ya estaba, «Quitar». Tocar afuera la cierra sin cambiar nada.
import {
  type SheetInput,
  type SheetModel,
  reviewTexts as texts,
} from '../../../modules/receipt-upload/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../ui/Button.css';
import '../ui/Sheet.css';
import './ReviewSheet.css';

const Field = ({ input, sheet }: { input: SheetInput; sheet: SheetModel }) => (
  <div>
    <label class="f" for={`sheet-${input.name}`}>
      {input.label}
    </label>
    <div class={sheet.error ? 'field bad' : 'field'}>
      {input.money && <span class="pre">$</span>}
      <input
        class="inp"
        id={`sheet-${input.name}`}
        value={input.value}
        inputMode={input.numeric ? 'decimal' : 'text'}
        autoComplete="off"
        onInput={(event) => sheet.setInput(input.name, event.currentTarget.value)}
      />
    </div>
  </div>
);

// Los que van de a dos (la cantidad y el precio) comparten un renglón.
function Fields({ sheet }: { sheet: SheetModel }) {
  const rows: SheetInput[][] = [];
  for (const input of sheet.inputs) {
    const last = rows.at(-1);
    if (input.half && last?.length === 1 && last[0]?.half) last.push(input);
    else rows.push([input]);
  }
  return (
    <>
      {rows.map((row) =>
        row.length === 2 ? (
          <div class="two" key={row[0]?.name}>
            {row.map((input) => (
              <Field key={input.name} input={input} sheet={sheet} />
            ))}
          </div>
        ) : (
          <Field key={row[0]?.name} input={row[0] as SheetInput} sheet={sheet} />
        ),
      )}
    </>
  );
}

const Discounts = ({ sheet }: { sheet: SheetModel }) => (
  <>
    <p class="f">{texts.lineDiscounts}</p>
    {sheet.discounts?.map((discount, index) => (
      <div class="discount-row" key={String(index)}>
        <div class="field">
          <input
            class="inp"
            aria-label={texts.discountName}
            value={discount.name}
            onInput={(event) => sheet.setDiscount(index, 'name', event.currentTarget.value)}
          />
        </div>
        <div class="field">
          <input
            class="inp"
            aria-label={texts.discountAmount}
            inputMode="decimal"
            value={discount.amount}
            onInput={(event) => sheet.setDiscount(index, 'amount', event.currentTarget.value)}
          />
        </div>
        <button
          type="button"
          class="icon-button"
          aria-label={texts.removeDiscount}
          onClick={() => sheet.removeDiscount(index)}
        >
          <Icon name="x" />
        </button>
      </div>
    ))}
    <button type="button" class="link-btn" onClick={sheet.addDiscount}>
      <Icon name="plus" />
      {texts.addLineDiscount}
    </button>
  </>
);

export const ReviewSheet = ({ sheet }: { sheet: SheetModel }) => (
  <div class="sheet">
    <button
      type="button"
      class="scrim"
      tabIndex={-1}
      aria-label={texts.close}
      onClick={sheet.close}
    />
    <div class="panel" role="dialog" aria-modal="true" aria-label={sheet.title}>
      <h3>{sheet.title}</h3>
      {sheet.note && <p class="q">{sheet.note}</p>}
      <Fields sheet={sheet} />
      {sheet.discounts && <Discounts sheet={sheet} />}
      {sheet.error && (
        <p class="err" role="alert">
          <Icon name="alert" />
          <span>{sheet.error}</span>
        </p>
      )}
      <div class="stack">
        <button type="button" class="btn primary block" onClick={sheet.done}>
          {texts.done}
        </button>
        {sheet.removeLabel && (
          <button type="button" class="link-btn danger" onClick={sheet.remove}>
            <Icon name="trash" />
            {sheet.removeLabel}
          </button>
        )}
      </div>
    </div>
  </div>
);
