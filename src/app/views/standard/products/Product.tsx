// El detalle de un producto (06 · pantalla 2; maqueta 3): su nombre, que se toca para cambiarlo, su
// unidad, su código y, sin código de barras, su comercio; la evolución del precio en los últimos 12
// meses, con el mes elegido arriba, cuánto cambió y la tabla de cada mes; sus compras, la más nueva
// arriba, que se abren; y, sin código de barras, «Unir con otro».
import type { ShellModel } from '../../../modules/app/model.ts';
import {
  type ProductModel,
  type ProductView,
  texts,
  useProduct,
} from '../../../modules/products/model.ts';
import { NameSheet } from '../app/NameSheet.tsx';
import { SubPage } from '../app/SubPage.tsx';
import { Icon } from '../ui/Icon.tsx';
import { PriceChart } from './PriceChart.tsx';
import '../analysis/Spending.css';
import './Products.css';
import './Product.css';
import '../purchases/Editing.css';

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
    <div class="list bought">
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

const Body = ({ view, model }: { view: ProductView; model: ProductModel }) => (
  <>
    <Facts view={view} model={model} />
    {!model.canEdit && <p class="hint">{texts.offline}</p>}
    <Evolution view={view} model={model} />
    <Purchases view={view} model={model} />
    {model.merge && (
      <div class="merge">
        <button
          type="button"
          class="btn block"
          disabled={!model.canEdit}
          onClick={model.merge.start}
        >
          <Icon name="link" />
          {texts.merge}
        </button>
        <p class="hint">{model.merge.hint}</p>
      </div>
    )}
  </>
);

export function Product({ shell }: { shell: ShellModel }) {
  const model = useProduct();
  return (
    <SubPage
      shell={shell}
      title={texts.product}
      class="products product"
      texts={{
        loading: texts.productLoading,
        failed: texts.productFailed,
        gone: texts.productGone,
      }}
      state={model.state}
      retry={model.retry}
      after={model.sheet && <NameSheet sheet={model.sheet} />}
    >
      {() => <Body view={model.view as ProductView} model={model} />}
    </SubPage>
  );
}
