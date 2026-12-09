// El dibujo de las barras de la maqueta 3: en Gastos, antes de la primera compra.
import './ChartArt.css';

export const ChartArt = () => (
  <svg class="art chart-art" viewBox="0 0 96 96" aria-hidden="true">
    <rect x="16" y="52" width="12" height="28" rx="3" />
    <rect x="34" y="38" width="12" height="42" rx="3" />
    <rect x="52" y="46" width="12" height="34" rx="3" />
    <rect x="70" y="22" width="12" height="58" rx="3" />
    <path d="M10 84h76" />
  </svg>
);
