// Lo que cuesta leer tickets (08 · pantalla 2; maqueta 3): el mes con «anterior» y «siguiente», su
// gasto y sus lecturas, la más nueva arriba, cada una con su costo. Se llega desde Configuración.
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type CostRow,
  type ReadingCostsModel,
  texts,
  useReadingCosts,
} from '../../../modules/settings/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { LoadFailed } from './LoadFailed.tsx';
import '../ui/Button.css';
import '../ui/List.css';
import './Settings.css';
import './ReadingCosts.css';

const MonthNav = ({ model }: { model: ReadingCostsModel }) => (
  <div class="monthnav">
    <button
      type="button"
      class="icon-button"
      aria-label={texts.previousMonth}
      disabled={!model.canGoBack}
      onClick={model.previous}
    >
      <Icon name="back" />
    </button>
    <div class="mid">
      <b>{model.title}</b>
      {model.state === 'ready' && <span class="num">{model.summary}</span>}
    </div>
    <button
      type="button"
      class="icon-button"
      aria-label={texts.nextMonth}
      disabled={!model.canGoForward}
      onClick={model.next}
    >
      <Icon name="chev" />
    </button>
  </div>
);

const Reading = ({ row }: { row: CostRow }) => (
  <>
    <span class="main">
      <b>{row.title}</b>
      <small class="num">{row.detail}</small>
    </span>
    <b class="num">{row.cost}</b>
  </>
);

function Readings({ model }: { model: ReadingCostsModel }) {
  if (model.state === 'loading') return <div class="list settings-skeleton" />;
  if (model.state === 'failed')
    return <LoadFailed message={texts.costsFailed} retry={model.retry} />;
  if (model.rows.length === 0)
    return (
      <div class="costs-empty">
        <p>{texts.noReadingsThisMonth}</p>
      </div>
    );
  return (
    <ul class="list" aria-label={model.title}>
      {model.rows.map((row) => (
        <li key={row.id}>
          {row.purchaseId === null ? (
            <div class="row reading">
              <Reading row={row} />
            </div>
          ) : (
            <button
              type="button"
              class="row reading"
              onClick={() => model.openPurchase(row.purchaseId as string)}
            >
              <Reading row={row} />
              <Icon name="chev" class="chev" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ReadingCosts({ shell }: { shell: ShellModel }) {
  const model = useReadingCosts();
  return (
    <main aria-label={texts.costs}>
      <header class="sub-header">
        <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
          <Icon name="back" />
        </button>
        <h1>{texts.costs}</h1>
      </header>
      <MonthNav model={model} />
      <Readings model={model} />
    </main>
  );
}
