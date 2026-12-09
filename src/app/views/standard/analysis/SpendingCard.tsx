// El gasto del mes (07 · R1.1, R1.3; maqueta 3): el mes, lo que va gastado en grande con los
// centavos más chicos y lo que se llevaba a esta altura del mes pasado. En Inicio y arriba de Gastos.
import type { SpendingCardView } from '../../../modules/analysis/model.ts';
import { texts } from '../../../modules/analysis/model.ts';
import './SpendingCard.css';

const LastMonth = ({ lastMonth }: { lastMonth: SpendingCardView['lastMonth'] }) =>
  'first' in lastMonth ? (
    <p>{lastMonth.first}</p>
  ) : (
    <p>
      {texts.soFar} <b class="num">{lastMonth.amount}</b>
      {lastMonth.change && <span class="num"> {lastMonth.change}</span>}
    </p>
  );

export const SpendingCard = ({ view }: { view: SpendingCardView }) => (
  <div class="card spend">
    <div class="lab">
      <span>{view.label}</span>
    </div>
    <div class="amt num">
      {view.amount}
      <small>{view.cents}</small>
    </div>
    <LastMonth lastMonth={view.lastMonth} />
  </div>
);
