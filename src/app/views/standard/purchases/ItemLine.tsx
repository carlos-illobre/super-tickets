// Un ítem en la revisión y en el detalle de una compra (03 · R4.3; 04 · R3.1, R3.3, R4.1; maqueta 3):
// el nombre del producto, la descripción y el código, la cantidad por el precio, sus descuentos y lo
// pagado, o lo que no da. Se toca para corregirlo. En el detalle de una compra el nombre lleva a su
// producto; en la revisión todavía no hay producto, y es solo el nombre.
import {
  type LineView,
  reviewTexts as texts,
} from '../../../modules/receipt-upload/review/model.ts';
import { Icon } from '../ui/Icon.tsx';
import './ItemLine.css';

export type Line = Omit<LineView, 'unread'> & { unread?: boolean };

type Props = { line: Line; canEdit: boolean; edit(): void; open: (() => void) | undefined };

const Name = ({ name, open }: { name: string; open: (() => void) | undefined }) =>
  open ? (
    <button type="button" class="nm" onClick={open}>
      <span>{name}</span>
      <Icon name="chev" class="chev" />
    </button>
  ) : (
    <b class="nm">{name}</b>
  );

export const ItemLine = ({ line, canEdit, edit, open }: Props) => (
  <li id={line.target} class={line.flagged ? 'item flag' : 'item'}>
    <Name name={line.name} open={open} />
    <button type="button" class="body" disabled={!canEdit} onClick={edit}>
      <div class="mono">{line.detail}</div>
      <div class="ln main">
        <span class="l num">{line.line}</span>
        <span class="num">{line.amount}</span>
      </div>
      {line.discounts.map((discount) => (
        <div key={discount.name} class="ln">
          <span class="l">{discount.name}</span>
          <span class="num">{discount.amount}</span>
        </div>
      ))}
      {line.mismatch || line.unread ? (
        <p class={line.mismatch ? 'err' : 'err warning'}>
          <Icon name="alert" />
          <span>{line.mismatch ?? texts.lineUnread}</span>
        </p>
      ) : (
        <div class="ln paid">
          <span class="l">{texts.paid}</span>
          <span class="num">{line.paid}</span>
        </div>
      )}
    </button>
  </li>
);
