// El mes con sus flechas (maqueta 3): «anterior» a la izquierda, el mes y su resumen en el medio y
// «siguiente» a la derecha; cada flecha, apagada cuando no hay adónde ir.
import { texts } from '../../../modules/app/model.ts';
import { Icon } from './Icon.tsx';
import './MonthNav.css';

type Props = {
  title: string;
  summary: string | null;
  canGoPrevious: boolean;
  canGoNext: boolean;
  previous: () => void;
  next: () => void;
};

export const MonthNav = (props: Props) => (
  <div class="monthnav">
    <button
      type="button"
      class="icon-button"
      aria-label={texts.previousMonth}
      disabled={!props.canGoPrevious}
      onClick={props.previous}
    >
      <Icon name="prev" />
    </button>
    <div class="mid">
      <b>{props.title}</b>
      {props.summary !== null && <span class="num">{props.summary}</span>}
    </div>
    <button
      type="button"
      class="icon-button"
      aria-label={texts.nextMonth}
      disabled={!props.canGoNext}
      onClick={props.next}
    >
      <Icon name="chev" />
    </button>
  </div>
);
