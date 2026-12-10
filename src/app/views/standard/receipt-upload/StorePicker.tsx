// La hoja para elegir el comercio de un ticket (03 · R4.3; 05 · R1.4; maqueta 3): la lista con el
// elegido tildado y, si el ticket no tiene CUIT, «Comercio nuevo, sin CUIT». Tocar afuera la cierra.
import {
  type StorePickerModel,
  reviewTexts as texts,
} from '../../../modules/receipt-upload/review/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../ui/Button.css';
import '../ui/List.css';
import '../ui/Sheet.css';
import './ReviewSheet.css';

function Choices({ picker }: { picker: StorePickerModel }) {
  if (picker.state === 'loading')
    return <div class="list picker-skeleton" role="status" aria-label={texts.loading} />;
  if (picker.state === 'failed')
    return (
      <div class="stack">
        <p class="err" role="alert">
          <Icon name="alert" />
          <span>{texts.storesFailed}</span>
        </p>
        <button type="button" class="btn block" onClick={picker.retry}>
          {texts.retry}
        </button>
      </div>
    );
  return (
    <div class="list stores-list">
      {picker.rows.map((row) => (
        <button
          key={row.id}
          type="button"
          class="row"
          aria-current={row.chosen ? 'true' : undefined}
          onClick={() => picker.choose(row.id)}
        >
          <span class="main">
            <b>{row.name}</b>
            <small class="num">{row.detail}</small>
          </span>
          {row.chosen && <Icon name="check" class="chosen" />}
        </button>
      ))}
    </div>
  );
}

export const StorePicker = ({ picker }: { picker: StorePickerModel }) => (
  <div class="sheet">
    <button
      type="button"
      class="scrim"
      tabIndex={-1}
      aria-label={texts.close}
      onClick={picker.close}
    />
    <div class="panel" role="dialog" aria-modal="true" aria-label={texts.store}>
      <h3>{texts.store}</h3>
      <p class="q">{texts.storeQuestion}</p>
      <Choices picker={picker} />
      {picker.canCreate && (
        <div class="stack">
          <button type="button" class="btn block" onClick={picker.create}>
            <Icon name="plus" />
            {texts.createStore}
          </button>
        </div>
      )}
    </div>
  </div>
);
