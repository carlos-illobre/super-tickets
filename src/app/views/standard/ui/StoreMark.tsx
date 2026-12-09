// La marca de un comercio (05 · R1.6; maqueta 3): un círculo con su inicial, en uno de los 8 colores
// de la paleta. Es decorativa: el nombre va al lado.
import './StoreMark.css';

export const StoreMark = ({ initial, color }: { initial: string; color: number }) => (
  <span class={`store-mark c${color}`} aria-hidden="true">
    {initial}
  </span>
);
