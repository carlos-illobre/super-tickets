// Los tickets en curso (03 · pantalla 2; maqueta 3), en Inicio: cada uno con su estado, cuándo se
// cargó y, si no se pudo leer o mandar, sus opciones; uno para revisar abre la revisión. «Descartar»
// pide confirmación (R2.8).
import {
  type Card,
  type PendingModel,
  texts,
  usePendingReceipts,
} from '../../../modules/receipt-upload/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { ConfirmSheet } from '../ui/Sheet.tsx';
import '../ui/Section.css';
import './PendingReceipts.css';

const Steps = ({ card }: { card: Card }) => (
  <>
    <ul class="steps">
      {card.steps?.map((step) => (
        <li key={step.name} class={`step ${step.state}`}>
          {step.state === 'done' ? (
            <Icon name="check" />
          ) : step.state === 'now' ? (
            <Icon name="load" class="spin" />
          ) : (
            <span class="dot" />
          )}
          {step.name}
        </li>
      ))}
    </ul>
    <small class="keep">{texts.keepUploading}</small>
  </>
);

const icons = { reading: 'load', review: 'alert', duplicate: 'dup', failed: 'x' } as const;

const labels = {
  retry: texts.retry,
  another: texts.another,
  manual: texts.manual,
  discard: texts.discard,
} as const;

const Actions = ({ card, model }: { card: Card; model: PendingModel }) => {
  const act = {
    retry: model.retry,
    another: model.takeAnother,
    manual: model.complete,
    discard: model.askDiscard,
  };
  return (
    <div class="btns">
      {card.actions.map((action) => (
        <button
          key={action}
          type="button"
          class={action === 'discard' ? 'btn small quiet' : 'btn small'}
          disabled={!model.canAct}
          onClick={() => act[action](card.key)}
        >
          {labels[action]}
        </button>
      ))}
    </div>
  );
};

const Top = ({ card }: { card: Card }) => (
  <>
    <span class={`ic ${card.look}`}>
      <Icon name={icons[card.look]} class={card.look === 'reading' ? 'spin' : ''} />
    </span>
    <div class={`st ${card.look}`}>
      {card.title}
      {card.detail === null ? null : <small>{card.detail}</small>}
      <small>{card.meta}</small>
    </div>
  </>
);

// Uno para revisar o repetido se toca entero y abre su pantalla.
const PendingCard = ({ card, model }: { card: Card; model: PendingModel }) => (
  <li class="pt" aria-label={card.title}>
    {card.look === 'review' || card.look === 'duplicate' ? (
      <button type="button" class="top open" onClick={() => model.open(card.key)}>
        <Top card={card} />
        <Icon name="chev" class="chev" />
      </button>
    ) : (
      <div class="top">
        <Top card={card} />
      </div>
    )}
    {card.steps === null ? null : <Steps card={card} />}
    {card.actions.length === 0 ? null : <Actions card={card} model={model} />}
  </li>
);

export function PendingReceipts() {
  const model = usePendingReceipts();
  if (model.cards.length === 0) return null;
  return (
    <section aria-labelledby="pending-title">
      <h2 class="sec" id="pending-title">
        {texts.pendingTitle}
      </h2>
      <ul class="list">
        {model.cards.map((card) => (
          <PendingCard key={card.key} card={card} model={model} />
        ))}
      </ul>
      {model.confirming ? (
        <ConfirmSheet
          question={texts.discardQuestion}
          detail={texts.discardDetail}
          confirm={texts.discard}
          cancel={texts.discardCancel}
          onConfirm={model.confirmDiscard}
          onCancel={model.cancelDiscard}
        />
      ) : null}
    </section>
  );
}
