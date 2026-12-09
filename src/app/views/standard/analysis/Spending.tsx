// Gastos (07 · pantalla 1; maqueta 3): arriba, lo que va del mes contra el mes pasado a esta altura;
// las barras de los meses con su escala, el mes en curso rayado y el elegido resaltado, con su gasto y
// cuántas compras; los meses en lista; y la inflación personal del mes en curso y del anterior, con su
// cobertura, y la acumulada. Sin compras, «Cargar ticket».
import {
  type InflationRow,
  type SpendingModel,
  type SpendingView,
  texts,
  useSpending,
} from '../../../modules/analysis/model.ts';
import { UploadButton } from '../receipt-upload/UploadButton.tsx';
import { Icon } from '../ui/Icon.tsx';
import { ChartArt } from './ChartArt.tsx';
import { SpendingCard } from './SpendingCard.tsx';
import '../ui/List.css';
import '../ui/Section.css';
import './Spending.css';

const Bars = ({ view, model }: { view: SpendingView; model: SpendingModel }) => (
  <>
    <fieldset class="bars" aria-label={texts.bars}>
      {view.grid.map((line) => (
        <div key={line.label} class="g" style={{ bottom: line.bottom }}>
          <span>{line.label}</span>
        </div>
      ))}
      {view.bars.map((bar) => (
        <button
          key={bar.month}
          type="button"
          class={`${bar.current ? 'cur ' : ''}${bar.month === model.selected?.month ? 'sel' : ''}`}
          aria-label={bar.name}
          aria-pressed={bar.month === model.selected?.month}
          onClick={() => model.select(bar.month)}
        >
          <i style={{ height: bar.height }} />
        </button>
      ))}
    </fieldset>
    <div class="barlab">
      {view.bars.map((bar) => (
        <span key={bar.month} class={bar.month === model.selected?.month ? 'sel' : undefined}>
          {bar.label}
        </span>
      ))}
    </div>
  </>
);

const Months = ({ view, model }: { view: SpendingView; model: SpendingModel }) => (
  <div class="card months">
    <Bars view={view} model={model} />
    {model.selected && (
      <div class="selrow">
        <span class="ln">
          <b>{model.selected.title}</b>
          <b class="num">{model.selected.amount}</b>
        </span>
        <small>{model.selected.detail}</small>
      </div>
    )}
    <details class="tbl">
      <summary>
        <Icon name="chev" />
        {texts.monthsAsList}
      </summary>
      {view.list.map((row) => (
        <div key={row.month} class="ln">
          <span class="l">{row.title}</span>
          <span class="num">{row.amount}</span>
        </div>
      ))}
    </details>
  </div>
);

const Inflation = ({ row }: { row: InflationRow }) => (
  <div class="row infl">
    <span class="main">
      <b>
        {row.title} {row.current && <span class="tag">{texts.current}</span>}
      </b>
      <small>{row.detail}</small>
    </span>
    {row.value && <span class="v num">{row.value}</span>}
  </div>
);

const Ready = ({ view, model }: { view: SpendingView; model: SpendingModel }) => (
  <>
    <SpendingCard view={view.card} />
    <h2 class="sec">{view.title}</h2>
    <Months view={view} model={model} />
    <h2 class="sec">{texts.inflation}</h2>
    {view.inflation ? (
      <div class="list">
        {view.inflation.rows.map((row) => (
          <Inflation key={row.month} row={row} />
        ))}
        {view.inflation.accumulated && <Inflation row={view.inflation.accumulated} />}
      </div>
    ) : (
      <div class="card">
        <p class="strong">{texts.oneMoreMonth}</p>
        <p class="hint">{texts.oneMoreMonthHint}</p>
      </div>
    )}
  </>
);

function Content({ model }: { model: SpendingModel }) {
  if (model.state === 'loading')
    return <div class="card spending-skeleton" role="status" aria-label={texts.loading} />;
  if (model.state === 'failed')
    return (
      <div class="empty">
        <p>{texts.failed}</p>
        <button type="button" class="btn" onClick={model.retry}>
          {texts.retry}
        </button>
      </div>
    );
  if (model.state === 'none')
    return (
      <div class="empty">
        <ChartArt />
        <p>{texts.empty}</p>
        <UploadButton canUpload={model.canUpload} upload={model.upload} />
      </div>
    );
  return <Ready view={model.view as SpendingView} model={model} />;
}

export function Spending() {
  const model = useSpending();
  return (
    <main aria-label={texts.screen} class="spending">
      <h1 class="screen-title">{texts.screen}</h1>
      <Content model={model} />
    </main>
  );
}
