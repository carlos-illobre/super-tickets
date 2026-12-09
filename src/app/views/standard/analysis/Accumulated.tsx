// La inflación acumulada abierta en sus meses (07 · R2.6, R2.8; maqueta 3): en grande, con cuántos de
// los 12 meses tienen número; abajo, cada mes, el más nuevo arriba, con su inflación y su cobertura o
// por qué no tiene número. Tocar un mes con número abre sus productos.

import {
  type AccumulatedModel,
  type AccumulatedMonth,
  type AccumulatedView,
  texts,
  useAccumulated,
} from '../../../modules/analysis/model.ts';
import type { ShellModel } from '../../../modules/app/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { MonthLabel } from './MonthLabel.tsx';
import { SubScreen } from './SubScreen.tsx';

const Row = ({ row, open }: { row: AccumulatedMonth; open: (month: string) => void }) =>
  row.opens ? (
    <button type="button" class="row" onClick={() => open(row.month)}>
      <MonthLabel row={row} />
      <span class="end">
        <b class="num">{row.value}</b>
      </span>
      <Icon name="chev" class="chev" />
    </button>
  ) : (
    <div class="row">
      <MonthLabel row={row} />
      <span class="end">
        <small>{row.value}</small>
      </span>
    </div>
  );

const Months = ({ view, model }: { view: AccumulatedView; model: AccumulatedModel }) => (
  <>
    <div class="card spend">
      <div class="lab">
        <span>{texts.accumulated}</span>
      </div>
      <div class="amt num">{view.value}</div>
      <p>
        {texts.chained[0]}
        <b>{view.months}</b>
        {texts.chained[1]}
      </p>
    </div>
    <h2 class="sec">{texts.monthsInside}</h2>
    <div class="list">
      {view.rows.map((row) => (
        <Row key={row.month} row={row} open={model.open} />
      ))}
    </div>
  </>
);

export function Accumulated({ shell }: { shell: ShellModel }) {
  const model = useAccumulated();
  return (
    <SubScreen
      shell={shell}
      title={texts.accumulatedScreen}
      state={model.state}
      retry={model.retry}
    >
      {() => <Months view={model.view as AccumulatedView} model={model} />}
    </SubScreen>
  );
}
