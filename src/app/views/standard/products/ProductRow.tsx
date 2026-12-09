// Un producto en una lista (06 · R4.3; maqueta 3): su nombre, su comercio y cuántas veces se compró, y
// a la derecha su último precio por unidad o por kilo. Se toca: en Productos abre el detalle; en
// «Unir con otro», lo elige.
import type { ProductRowView } from '../../../modules/products/model.ts';

type Props = { row: ProductRowView; open: (id: string) => void; disabled?: boolean };

export const ProductRow = ({ row, open, disabled = false }: Props) => (
  <button type="button" class="row" disabled={disabled} onClick={() => open(row.id)}>
    <span class="main">
      <b>{row.name}</b>
      <small>{row.detail}</small>
    </span>
    <span class="end">
      <b class="num">{row.price}</b>
      <small>{row.per}</small>
    </span>
  </button>
);
