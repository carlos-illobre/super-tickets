// «Ver ticket» (04 · R3.2; maqueta 3): las copias chicas a pantalla completa sobre fondo oscuro, una
// debajo de la otra, con «Alejar» y «Acercar», y la nota de que la foto original no se guarda.
import { type ReceiptModel, texts } from '../../../modules/purchases/model.ts';
import { Icon } from '../ui/Icon.tsx';
import './ReceiptViewer.css';

function Copies({ model }: { model: ReceiptModel }) {
  if (model.state === 'loading') return <div class="viewer-wait" role="status" />;
  if (model.state === 'failed') return <p class="viewer-failed">{texts.receiptFailed}</p>;
  return (
    <>
      {model.copies.map((copy) => (
        <figure key={copy.url}>
          <img src={copy.url} alt={texts.copyAlt} />
          {copy.caption && <figcaption class="cap">{copy.caption}</figcaption>}
        </figure>
      ))}
      <p class="cap">{texts.copyNote}</p>
    </>
  );
}

export const ReceiptViewer = ({ model }: { model: ReceiptModel }) =>
  model.state === 'closed' ? null : (
    <div class="viewer" role="dialog" aria-label={texts.receipt}>
      <div class="bar">
        <button type="button" class="icon-button" aria-label={texts.close} onClick={model.close}>
          <Icon name="x" />
        </button>
        <b>{texts.receipt}</b>
        <button
          type="button"
          class="icon-button"
          aria-label={texts.zoomOut}
          disabled={!model.canZoomOut}
          onClick={model.zoomOut}
        >
          <Icon name="zout" />
        </button>
        <button
          type="button"
          class="icon-button"
          aria-label={texts.zoomIn}
          disabled={!model.canZoomIn}
          onClick={model.zoomIn}
        >
          <Icon name="zin" />
        </button>
      </div>
      <div class="sc">
        <div class="in" style={{ width: model.zoom }}>
          <Copies model={model} />
        </div>
      </div>
    </div>
  );
