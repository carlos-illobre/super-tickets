// El detalle de una compra (04 · pantalla 2; maqueta 3), con las mismas partes que la revisión: el
// comercio, la sucursal, la fecha, la hora y el número; cada ítem con su producto, su renglón, sus
// descuentos y lo pagado, resaltado si no da; los descuentos sobre la compra entera; los totales con
// la marca «no cierra». Todo se toca para corregirlo (R4.1). Abajo, «Borrar compra» con su
// confirmación (R5.1); al pie, «Ver ticket».
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type PurchaseModel,
  type PurchaseView,
  texts,
  usePurchase,
} from '../../../modules/purchases/model.ts';
import { Editable } from '../receipt-upload/ReviewParts.tsx';
import { ReviewSheet } from '../receipt-upload/ReviewSheet.tsx';
import { StorePicker } from '../receipt-upload/StorePicker.tsx';
import { Icon } from '../ui/Icon.tsx';
import { ImageViewer } from '../ui/ImageViewer.tsx';
import { ConfirmSheet } from '../ui/Sheet.tsx';
import { StoreMark } from '../ui/StoreMark.tsx';
import '../settings/Settings.css';
import '../ui/Button.css';
import '../ui/List.css';
import '../ui/Section.css';
import './Purchase.css';
import './Editing.css';

const Body = ({ view, model }: { view: PurchaseView; model: PurchaseModel }) => (
  <>
    <p class="edit-hint">{texts.editHint}</p>
    <Editable
      facts={view.facts}
      lines={{ title: view.itemsTitle, add: texts.addItem, none: texts.none, lines: view.items }}
      discounts={view.purchaseDiscounts}
      totals={{ totals: view.totals, total: view.total, mark: view.notBalanced }}
      model={model}
    />
    {!model.canEdit && <p class="hint">{texts.offline}</p>}
    <div class="remove">
      <button
        type="button"
        class="link-btn danger"
        disabled={!model.canEdit}
        onClick={model.remove.ask}
      >
        <Icon name="trash" />
        {texts.remove}
      </button>
    </div>
    {model.remove.asking && (
      <ConfirmSheet
        question={view.removeQuestion}
        detail={texts.removeDetail}
        confirm={texts.remove}
        cancel={texts.cancel}
        onConfirm={model.remove.confirm}
        onCancel={model.remove.cancel}
      />
    )}
  </>
);

function Content({ model }: { model: PurchaseModel }) {
  if (model.state === 'loading')
    return <div class="list purchase-skeleton" role="status" aria-label={texts.loading} />;
  if (model.state === 'missing')
    return (
      <div class="purchase-empty">
        <p>{texts.missing}</p>
      </div>
    );
  if (model.state === 'failed')
    return (
      <div class="purchase-empty">
        <p>{texts.failed}</p>
        <button type="button" class="btn" onClick={model.retry}>
          {texts.retry}
        </button>
      </div>
    );
  return <Body view={model.view as PurchaseView} model={model} />;
}

export function Purchase({ shell }: { shell: ShellModel }) {
  const model = usePurchase();
  const copies = model.view?.copyCount ?? 0;
  return (
    <main aria-label={texts.screen} class="purchase">
      <header class="sub-header">
        <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
          <Icon name="back" />
        </button>
        <h1>{model.view?.title ?? texts.screen}</h1>
      </header>
      <Content model={model} />
      {copies > 0 && (
        <div class="foot">
          <button type="button" class="btn block" onClick={model.receipt.open}>
            <Icon name="img" />
            {texts.seeReceipt}
          </button>
        </div>
      )}
      {model.sheet && <ReviewSheet sheet={model.sheet} />}
      {model.stores && <StorePicker picker={model.stores} />}
      <ImageViewer
        model={model.receipt}
        texts={{
          title: texts.receipt,
          alt: texts.copyAlt,
          note: texts.copyNote,
          textNote: texts.mailCopyNote,
          failed: texts.receiptFailed,
          close: texts.close,
          zoomOut: texts.zoomOut,
          zoomIn: texts.zoomIn,
        }}
      />
    </main>
  );
}

// La marca chica del comercio para el aviso «Guardada…» (05 · R1.6): el aviso la toma de acá, la
// pantalla que abre su «Ver», para no sumarle peso al arranque (ADR-005).
export const SmallMark = ({ mark }: { mark: Parameters<typeof StoreMark>[0] }) => (
  <StoreMark {...mark} small />
);
