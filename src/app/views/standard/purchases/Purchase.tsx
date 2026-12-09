// El detalle de una compra (04 · pantalla 2; maqueta 3): el comercio, la sucursal, la fecha, la hora
// y el número, que se tocan para corregirlos; cada ítem con su producto, su renglón, sus descuentos y
// lo pagado, resaltado si no da; los descuentos sobre la compra entera; los totales con la marca «no
// cierra» y el total, que también se corrige; al pie «Ver ticket».
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type FieldFact,
  type ItemView,
  type PurchaseModel,
  type PurchaseView,
  texts,
  usePurchase,
} from '../../../modules/purchases/model.ts';
import type { FieldName } from '../../../modules/receipt-upload/model.ts';
import { Facts, Totals } from '../receipt-upload/ReviewParts.tsx';
import { ReviewSheet } from '../receipt-upload/ReviewSheet.tsx';
import { Icon } from '../ui/Icon.tsx';
import { ImageViewer } from '../ui/ImageViewer.tsx';
import '../settings/Settings.css';
import '../ui/Button.css';
import '../ui/List.css';
import '../ui/Section.css';
import './Purchase.css';
import './Editing.css';

const Item = ({ item }: { item: ItemView }) => (
  <li class={item.mismatch ? 'item flag' : 'item'}>
    <b class="nm">{item.name}</b>
    <div class="mono">{item.detail}</div>
    <div class="ln main">
      <span class="l num">{item.line}</span>
      <span class="num">{item.amount}</span>
    </div>
    {item.discounts.map((discount) => (
      <div key={discount.name} class="ln">
        <span class="l">{discount.name}</span>
        <span class="num">{discount.amount}</span>
      </div>
    ))}
    {item.mismatch ? (
      <p class="err">
        <Icon name="alert" />
        <span>{item.mismatch}</span>
      </p>
    ) : (
      <div class="ln paid">
        <span class="l">{texts.paid}</span>
        <span class="num">{item.paid}</span>
      </div>
    )}
  </li>
);

const Body = ({ view, model }: { view: PurchaseView; model: PurchaseModel }) => {
  const [store, ...facts] = view.facts as [FieldFact, ...FieldFact[]];
  return (
    <>
      <p class="edit-hint">{texts.editHint}</p>
      <div class="list facts">
        <div class="kv">
          <span class="k">{store.label}</span>
          <span class="v">{store.value}</span>
        </div>
      </div>
      <Facts
        facts={facts}
        canEdit={model.canEdit}
        edit={(field) => model.edit(field as FieldName)}
      />
      <h2 class="sec">{view.itemsTitle}</h2>
      <ul class="list items" aria-label={view.itemsTitle}>
        {view.items.map((item) => (
          <Item key={item.key} item={item} />
        ))}
      </ul>
      <h2 class="sec">{texts.purchaseDiscounts}</h2>
      {view.purchaseDiscounts.length === 0 ? (
        <p class="none">{texts.none}</p>
      ) : (
        <ul class="list purchase-discounts">
          {view.purchaseDiscounts.map((discount) => (
            <li key={discount.name} class="kv">
              <span class="v">{discount.name}</span>
              <span class="num">{discount.amount}</span>
            </li>
          ))}
        </ul>
      )}
      <Totals
        totals={view.totals}
        total={view.total}
        mark={view.notBalanced}
        canEdit={model.canEdit}
        edit={() => model.edit('totalCents')}
      />
      {!model.canEdit && <p class="hint">{texts.offline}</p>}
    </>
  );
};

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
      <ImageViewer
        model={model.receipt}
        texts={{
          title: texts.receipt,
          alt: texts.copyAlt,
          note: texts.copyNote,
          failed: texts.receiptFailed,
          close: texts.close,
          zoomOut: texts.zoomOut,
          zoomIn: texts.zoomIn,
        }}
      />
    </main>
  );
}
