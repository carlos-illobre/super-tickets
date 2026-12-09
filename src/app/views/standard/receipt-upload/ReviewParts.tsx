// Lo que se corrige en la revisión y en el detalle de una compra (03 · pantalla 3, R4.3; 04 · R4.1;
// maqueta 3): los datos, los renglones con lo marcado, los descuentos sobre la compra entera y el
// total, cada uno con su lápiz. Sin conexión, se ven pero no se tocan (03 · R4.7; 04 · R4.5).
import {
  type FieldName,
  type FormKind,
  type LineView,
  reviewTexts as texts,
} from '../../../modules/receipt-upload/model.ts';
import { Icon } from '../ui/Icon.tsx';

// Cada dato suelto, con su marca y su etiqueta si la tiene.
export type FactLike = {
  field: string;
  target?: string;
  label: string;
  value: string;
  empty?: boolean;
  flagged?: boolean;
  tag?: string | null;
};

type Editing = { canEdit: boolean };

const Facts = (props: Editing & { facts: FactLike[]; edit(field: string): void }) => (
  <div class="list facts">
    {props.facts.map((fact) => (
      <button
        key={fact.field}
        id={fact.target}
        type="button"
        class={fact.flagged ? 'kv flag' : 'kv'}
        disabled={!props.canEdit}
        onClick={() => props.edit(fact.field)}
      >
        <span class="k">{fact.label}</span>
        <span class={fact.empty ? 'v empty' : 'v'}>
          {fact.value}
          {fact.tag && <span class="tag warn">{fact.tag}</span>}
        </span>
        <Icon name="pen" class="pen" />
      </button>
    ))}
  </div>
);

type Line = Omit<LineView, 'unread'> & { unread?: boolean };

const Line = (props: Editing & { line: Line; edit(): void }) => {
  const { line } = props;
  return (
    <li id={line.target} class={line.flagged ? 'item flag' : 'item'}>
      <b class="nm">{line.name}</b>
      <button type="button" class="body" disabled={!props.canEdit} onClick={props.edit}>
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
};

const SectionTitle = (
  props: Editing & { id: string; title: string; add: string; onAdd(): void },
) => (
  <div class="sec-row">
    <h2 class="sec" id={props.id}>
      {props.title}
    </h2>
    <button type="button" class="link-btn" disabled={!props.canEdit} onClick={props.onAdd}>
      <Icon name="plus" />
      {props.add}
    </button>
  </div>
);

type LinesProps = Editing & {
  title: string;
  add: string;
  none: string;
  lines: Line[];
  edit(index: number | null): void;
};

const Lines = (props: LinesProps) => (
  <>
    <SectionTitle
      id="sec-lines"
      title={props.title}
      add={props.add}
      canEdit={props.canEdit}
      onAdd={() => props.edit(null)}
    />
    {props.lines.length === 0 ? (
      <p class="none">{props.none}</p>
    ) : (
      <ul class="list items" aria-label={props.title}>
        {props.lines.map((line, index) => (
          <Line
            key={line.target}
            line={line}
            canEdit={props.canEdit}
            edit={() => props.edit(index)}
          />
        ))}
      </ul>
    )}
  </>
);

type DiscountsProps = Editing & {
  discounts: { name: string; amount: string; index: number }[];
  edit(index: number | null): void;
};

const Discounts = (props: DiscountsProps) => (
  <>
    <SectionTitle
      id="sec-discounts"
      title={texts.purchaseDiscounts}
      add={texts.addDiscount}
      canEdit={props.canEdit}
      onAdd={() => props.edit(null)}
    />
    {props.discounts.length === 0 ? (
      <p class="none">{texts.none}</p>
    ) : (
      <div class="list purchase-discounts">
        {props.discounts.map((discount) => (
          <button
            key={discount.index}
            type="button"
            class="kv"
            disabled={!props.canEdit}
            onClick={() => props.edit(discount.index)}
          >
            <span class="v">{discount.name}</span>
            <span class="num">{discount.amount}</span>
            <Icon name="pen" class="pen" />
          </button>
        ))}
      </div>
    )}
  </>
);

type TotalsProps = Editing & {
  totals: { label: string; value: string }[];
  total: { value: string; empty: boolean; tag: string | null };
  // «no cierra por $ 300,00», en el detalle de una compra.
  mark?: string | null;
  edit(): void;
};

const Totals = (props: TotalsProps) => (
  <div class="totals-card">
    <div class="ticketcard totals">
      {props.totals.map((line) => (
        <div key={line.label} class="ln">
          <span class="l">{line.label}</span>
          <span class="num">{line.value}</span>
        </div>
      ))}
      <button
        id="f-totalCents"
        type="button"
        class="ln total"
        disabled={!props.canEdit}
        onClick={props.edit}
      >
        <span class="l">
          {texts.total} <Icon name="pen" class="pen" />
        </span>
        <span class={props.total.empty ? 'num empty' : 'num'}>{props.total.value}</span>
      </button>
      {props.total.tag && <p class="tag warn">{props.total.tag}</p>}
      {props.mark && (
        <p class="tag warn">
          <Icon name="alert" />
          {props.mark}
        </p>
      )}
    </div>
    <div class="zig" />
  </div>
);

type EditingModel = { canEdit: boolean; edit(kind: FormKind): void; pickStore(): void };

type EditableProps = {
  facts: FactLike[];
  lines: Pick<LinesProps, 'title' | 'add' | 'none' | 'lines'>;
  discounts: DiscountsProps['discounts'];
  totals: Pick<TotalsProps, 'totals' | 'total' | 'mark'>;
  model: EditingModel;
};

// Todo lo que se corrige, en orden: los datos, los renglones, los descuentos y los totales.
export const Editable = ({ facts, lines, discounts, totals, model }: EditableProps) => (
  <>
    <Facts
      facts={facts}
      canEdit={model.canEdit}
      edit={(field) =>
        field === 'store'
          ? model.pickStore()
          : model.edit({ kind: 'field', field: field as FieldName })
      }
    />
    <Lines
      {...lines}
      canEdit={model.canEdit}
      edit={(index) => model.edit({ kind: 'line', index })}
    />
    <Discounts
      discounts={discounts}
      canEdit={model.canEdit}
      edit={(index) => model.edit({ kind: 'discount', index })}
    />
    <Totals
      {...totals}
      canEdit={model.canEdit}
      edit={() => model.edit({ kind: 'field', field: 'totalCents' })}
    />
  </>
);
