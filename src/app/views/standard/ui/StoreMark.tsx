// La marca de un comercio (05 · R1.6; maqueta 3): el logo de Carrefour, Disco o Diarco, o un círculo
// con su inicial, en uno de los 8 colores de la paleta. Es decorativa: el nombre va al lado. Los logos
// son archivos aparte (no incrustados, por la política de contenido) y se bajan recién al mostrarse.
// La chica va al lado de un nombre: en el detalle de la compra, el aviso de guardado y el repetido.
import type { Chain } from '@super-tickets/shared/contracts/purchases';
import carrefour from '../stores/logos/carrefour.svg';
import diarco from '../stores/logos/diarco.webp';
import disco from '../stores/logos/disco.webp';
import './StoreMark.css';

const files = { carrefour, diarco, disco };

type Props = { initial: string; color: number; logo: Chain['logo']; small?: boolean };

export function StoreMark({ initial, color, logo, small = false }: Props) {
  const size = small ? ' small' : '';
  return logo ? (
    <span class={`store-mark logo ${logo}${size}`} aria-hidden="true">
      <img src={files[logo]} alt="" loading="lazy" />
    </span>
  ) : (
    <span class={`store-mark c${color}${size}`} aria-hidden="true">
      {initial}
    </span>
  );
}
