// Lo que se corrige en la revisión (03 · pantalla 3, R4.3; maqueta 3): los datos, los renglones con
// lo marcado, los descuentos sobre la compra entera y el total, cada uno con su lápiz. Sin conexión,
// se ven pero no se tocan (R4.7).
import {
  type LineView,
  type ReviewModel,
  type ReviewView,
  reviewTexts as texts,
} from '../../../modules/receipt-upload/model.ts';
import { Icon } from '../ui/Icon.tsx';

export const Facts = ({ view, model }: { view: ReviewView; model: ReviewModel }) => (
  <div class="list facts">
    {view.facts.map((fact) => {
      const value = (
        <span class={fact.empty ? 'v empty' : 'v'}>
          {fact.value}
          {fact.tag && <span class="tag warn">{fact.tag}</span>}
        </span>
      );
      const kv = fact.flagged ? 'kv flag' : 'kv';
      return fact.field === 'store' ? (
        <div key={fact.field} id={fact.target} class={kv}>
          <span class="k">{fact.label}</span>
          {value}
        </div>
      ) : (
        <button
          key={fact.field}
          id={fact.target}
          type="button"
          class={kv}
          disabled={!model.canEdit}
          onClick={() => model.edit({ kind: 'field', field: fact.field as never })}
        >
          <span class="k">{fact.label}</span>
          {value}
          <Icon name="pen" class="pen" />
        </button>
      );
    })}
  </div>
);

const Line = ({ line, index, model }: { line: LineView; index: number; model: ReviewModel }) => (
  <li id={line.target} class={line.flagged ? 'item flag' : 'item'}>
    <b class="nm">{line.name}</b>
    <button
      type="button"
      class="body"
      disabled={!model.canEdit}
      onClick={() => model.edit({ kind: 'line', index })}
    >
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

const SectionTitle = (props: {
  id: string;
  title: string;
  add: string;
  onAdd(): void;
  can: boolean;
}) => (
  <div class="sec-row">
    <h2 class="sec" id={props.id}>
      {props.title}
    </h2>
    <button type="button" class="link-btn" disabled={!props.can} onClick={props.onAdd}>
      <Icon name="plus" />
      {props.add}
    </button>
  </div>
);

export const Lines = ({ view, model }: { view: ReviewView; model: ReviewModel }) => (
  <>
    <SectionTitle
      id="sec-lines"
      title={texts.lines}
      add={texts.addLine}
      can={model.canEdit}
      onAdd={() => model.edit({ kind: 'line', index: null })}
    />
    {view.lines.length === 0 ? (
      <p class="none">{texts.noLines}</p>
    ) : (
      <ul class="list items" aria-label={texts.lines}>
        {view.lines.map((line, index) => (
          <Line key={line.target} line={line} index={index} model={model} />
        ))}
      </ul>
    )}
  </>
);

export const Discounts = ({ view, model }: { view: ReviewView; model: ReviewModel }) => (
  <>
    <SectionTitle
      id="sec-discounts"
      title={texts.purchaseDiscounts}
      add={texts.addDiscount}
      can={model.canEdit}
      onAdd={() => model.edit({ kind: 'discount', index: null })}
    />
    {view.purchaseDiscounts.length === 0 ? (
      <p class="none">{texts.none}</p>
    ) : (
      <div class="list purchase-discounts">
        {view.purchaseDiscounts.map((discount) => (
          <button
            key={discount.index}
            type="button"
            class="kv"
            disabled={!model.canEdit}
            onClick={() => model.edit({ kind: 'discount', index: discount.index })}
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

export const Totals = ({ view, model }: { view: ReviewView; model: ReviewModel }) => (
  <div class="totals-card">
    <div class="ticketcard totals">
      {view.totals.map((line) => (
        <div key={line.label} class="ln">
          <span class="l">{line.label}</span>
          <span class="num">{line.value}</span>
        </div>
      ))}
      <button
        id="f-totalCents"
        type="button"
        class="ln total"
        disabled={!model.canEdit}
        onClick={() => model.edit({ kind: 'field', field: 'totalCents' })}
      >
        <span class="l">
          {texts.total} <Icon name="pen" class="pen" />
        </span>
        <span class={view.total.empty ? 'num empty' : 'num'}>{view.total.value}</span>
      </button>
      {view.total.tag && <p class="tag warn">{view.total.tag}</p>}
    </div>
    <div class="zig" />
  </div>
);
