// La marca de un comercio (05 · R1.6; maqueta 3): el logo de Carrefour, Disco o Diarco, o un círculo
// con su inicial, en uno de los 8 colores de la paleta. Es decorativa: el nombre va al lado. Los logos
// son archivos aparte (no incrustados, por la política de contenido) y se bajan recién al mostrarse.
import type { Chain } from '@supermercado/shared/contracts/purchases';
import carrefour from '../stores/logos/carrefour.svg';
import diarco from '../stores/logos/diarco.webp';
import disco from '../stores/logos/disco.webp';
import './StoreMark.css';

const files = { carrefour, diarco, disco };

type Props = { initial: string; color: number; logo: Chain['logo'] };

export const StoreMark = ({ initial, color, logo }: Props) =>
  logo ? (
    <span class={`store-mark logo ${logo}`} aria-hidden="true">
      <img src={files[logo]} alt="" loading="lazy" />
    </span>
  ) : (
    <span class={`store-mark c${color}`} aria-hidden="true">
      {initial}
    </span>
  );
