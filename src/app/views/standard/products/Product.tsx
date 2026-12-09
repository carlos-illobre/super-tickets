// El detalle de un producto (06 · pantalla 2; maqueta 3): su nombre, su unidad, su código y, sin
// código de barras, su comercio (el nombre se toca para cambiarlo); la evolución del precio en los últimos 12 meses, con el mes elegido
// arriba, cuánto cambió y la tabla de cada mes; y sus compras, la más nueva arriba, que se abren.
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type ProductModel,
  type ProductView,
  texts,
  useProduct,
} from '../../../modules/products/model.ts';
import { NameSheet } from '../app/NameSheet.tsx';
import { Icon } from '../ui/Icon.tsx';
import { PriceChart } from './PriceChart.tsx';
import '../analysis/Spending.css';
import '../purchases/Purchase.css';
import '../purchases/Editing.css';
import '../settings/Settings.css';
import '../ui/List.css';
import '../ui/Section.css';
import './Products.css';
import './Product.css';

const Facts = ({ view, model }: { view: ProductView; model: ProductModel }) => (
  <div class="list facts">
    <button type="button" class="kv" disabled={!model.canEdit} onClick={model.rename}>
      <span class="k">{texts.name}</span>
      <span class="v">{view.name}</span>
      <Icon name="pen" class="pen" />
    </button>
    {view.facts.map((fact) => (
      <div key={fact.label} class="kv">
        <span class="k">{fact.label}</span>
        <span class="v">{fact.value}</span>
      </div>
    ))}
  </div>
);

function Evolution({ view, model }: { view: ProductView; model: ProductModel }) {
  const chart = model.chart;
  if (chart === null) return null;
  const { readout } = chart;
  return (
    <>
      <h2 class="sec">{texts.evolution}</h2>
      <div class="card chart">
        <div class="readout">
          <div>
            <div class="small">{readout.title}</div>
            <b class="num">{readout.price}</b>
          </div>
          <span class="num">
            {readout.change[0]}
            <br />
            {readout.change[1]}
          </span>
        </div>
        <PriceChart chart={chart.lines} selected={chart.selected} select={model.select} />
        {view.delta && (
          <p class="delta">
            {'only' in view.delta ? (
              view.delta.only
            ) : (
              <>
                <b>{view.delta.change}</b> {view.delta.against} · <b>{view.delta.year}</b>{' '}
                {texts.inTwelveMonths}
              </>
            )}
          </p>
        )}
        <details class="tbl">
          <summary>
            <Icon name="chev" />
            {texts.eachMonth}
          </summary>
          {view.months.map((month) => (
            <div key={month.month} class="ln">
              <span class="l">{month.month}</span>
              <span class="num">
                {month.price} <span class="small">{month.change}</span>
              </span>
            </div>
          ))}
        </details>
      </div>
    </>
  );
}

const Purchases = ({ view, model }: { view: ProductView; model: ProductModel }) => (
  <>
    <h2 class="sec">{texts.itsPurchases}</h2>
    <div class="list">
      {view.purchases.map((purchase) => (
        <button
          key={purchase.id}
          type="button"
          class="row"
          onClick={() => model.openPurchase(purchase.id)}
        >
          <span class="main">
            <b>{purchase.store.name}</b>
            <small class="num">{purchase.detail}</small>
            {purchase.discounts.map((discount) => (
              <small key={discount.name} class="discount">
                {discount.name} <span class="num">{discount.amount}</span>
              </small>
            ))}
          </span>
          <span class="end">
            <b class="num">{purchase.price}</b>
            <small>{view.per}</small>
          </span>
        </button>
      ))}
    </div>
  </>
);

function Content({ model }: { model: ProductModel }) {
  if (model.state === 'loading')
    return <div class="list purchase-skeleton" role="status" aria-label={texts.productLoading} />;
  if (model.state === 'ready') {
    const view = model.view as ProductView;
    return (
      <>
        <Facts view={view} model={model} />
        {!model.canEdit && <p class="hint">{texts.offline}</p>}
        <Evolution view={view} model={model} />
        <Purchases view={view} model={model} />
      </>
    );
  }
  return (
    <div class="purchase-empty">
      <p>{model.state === 'gone' ? texts.productGone : texts.productFailed}</p>
      {model.state === 'failed' && (
        <button type="button" class="btn" onClick={model.retry}>
          {texts.retry}
        </button>
      )}
    </div>
  );
}

export function Product({ shell }: { shell: ShellModel }) {
  const model = useProduct();
  return (
    <main aria-label={texts.product} class="purchase products product">
      <header class="sub-header">
        <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
          <Icon name="back" />
        </button>
        <h1>{texts.product}</h1>
      </header>
      <Content model={model} />
      {model.sheet && <NameSheet sheet={model.sheet} />}
    </main>
  );
}
