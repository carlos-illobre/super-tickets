// La caja para buscar de la maqueta 3: la lupa, lo escrito y «Borrar» cuando hay algo; queda arriba al
// desplazarse. Busca mientras se escribe: lo escrito va al modelo de la pantalla.
import { Icon } from '../ui/Icon.tsx';
import './SearchBox.css';

type Props = {
  value: string;
  placeholder: string;
  label: string;
  clearLabel: string;
  onInput(text: string): void;
  onClear(): void;
};

export const SearchBox = (props: Props) => (
  <div class="search">
    <div class="box">
      <Icon name="search" />
      <input
        type="search"
        value={props.value}
        placeholder={props.placeholder}
        aria-label={props.label}
        autoComplete="off"
        onInput={(event) => props.onInput(event.currentTarget.value)}
      />
      {props.value !== '' && (
        <button
          type="button"
          class="icon-button"
          aria-label={props.clearLabel}
          onClick={props.onClear}
        >
          <Icon name="x" />
        </button>
      )}
    </div>
  </div>
);
