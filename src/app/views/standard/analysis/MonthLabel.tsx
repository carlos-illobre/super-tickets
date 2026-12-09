// El mes de un renglón de inflación (maqueta 3): su nombre con «en curso» si es el en curso, y abajo lo
// que dice (la cobertura, o por qué no tiene número).
import { texts } from '../../../modules/analysis/model.ts';
import '../ui/List.css';

type Props = { row: { title: string; current: boolean; detail: string } };

export const MonthLabel = ({ row }: Props) => (
  <span class="main">
    <b>
      {row.title} {row.current && <span class="tag">{texts.current}</span>}
    </b>
    <small>{row.detail}</small>
  </span>
);
