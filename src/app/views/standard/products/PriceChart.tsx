// El gráfico de línea de la evolución del precio (06 · R5.3; maqueta 3): las tres líneas de guía con su
// precio, la inicial de los 12 meses, la línea punteada en el mes elegido y un punto por mes con
// compras; tocar la franja de un mes lo elige.
import { type PriceChart as Chart, chartSize, texts } from '../../../modules/products/model.ts';

type Props = { chart: Chart; selected: number; select: (index: number) => void };

export function PriceChart({ chart, selected, select }: Props) {
  const { width, height, left, top, bottom } = chartSize;
  const chosen = chart.points[selected];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={texts.chartLabel}>
      {chart.grid.map((line) => (
        <g key={line.label}>
          <line class="grid" x1={left - 10} x2={width} y1={line.y} y2={line.y} />
          <text x="0" y={line.y + 3.5}>
            {line.label}
          </text>
        </g>
      ))}
      {chart.axis.map((month) => (
        <text
          key={month.x}
          x={month.x}
          y={height - 4}
          text-anchor="middle"
          class={month.selected ? 'chosen' : undefined}
        >
          {month.letter}
        </text>
      ))}
      {chosen && <line class="mark" x1={chosen.x} x2={chosen.x} y1={top} y2={height - bottom} />}
      <polyline
        class="line"
        points={chart.points.map((point) => `${point.x},${point.y}`).join(' ')}
      />
      {chart.points.map((point, index) => (
        <circle
          key={point.title}
          class={index === selected ? 'point chosen' : 'point'}
          cx={point.x}
          cy={point.y}
          r={index === selected ? 6 : 4}
        />
      ))}
      {chart.points.map((point, index) => (
        // biome-ignore lint/a11y/noStaticElementInteractions: la franja de cada mes también está en la tabla de los meses, que se lee y se toca.
        <rect
          key={point.title}
          class="hit"
          x={point.from}
          y="0"
          width={point.to - point.from}
          height={height}
          onClick={() => select(index)}
        >
          <title>{point.title}</title>
        </rect>
      ))}
    </svg>
  );
}
