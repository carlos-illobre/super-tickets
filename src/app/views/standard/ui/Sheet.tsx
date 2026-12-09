// La hoja que sube desde abajo para confirmar lo que no se recupera (00 · R3.6; maqueta 3): la
// pregunta, lo que se pierde, el botón de peligro y «Cancelar». Tocar afuera es cancelar.
import './Sheet.css';

type ConfirmProps = {
  question: string;
  detail: string;
  confirm: string;
  cancel: string;
  onConfirm(): void;
  onCancel(): void;
};

export const ConfirmSheet = (props: ConfirmProps) => (
  <div class="sheet">
    <button
      type="button"
      class="scrim"
      tabIndex={-1}
      aria-label={props.cancel}
      onClick={props.onCancel}
    />
    <div class="panel" role="dialog" aria-modal="true" aria-label={props.question}>
      <h3>{props.question}</h3>
      <p class="q">{props.detail}</p>
      <div class="stack">
        <button type="button" class="btn danger block" onClick={props.onConfirm}>
          {props.confirm}
        </button>
        <button type="button" class="btn block" onClick={props.onCancel}>
          {props.cancel}
        </button>
      </div>
    </div>
  </div>
);
