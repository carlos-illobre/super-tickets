// Las hojas que suben desde abajo (maqueta 3). La de confirmar lo que no se recupera (00 · R3.6): la
// pregunta, lo que se pierde, el botón de peligro y «Cancelar»; tocar afuera es cancelar. La de
// cambiar algo: el título, los campos, el error si lo escrito no sirve, «Listo» y lo que venga
// después; tocar afuera la cierra sin cambiar nada.
import type { ComponentChildren } from 'preact';
import { Icon } from './Icon.tsx';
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

type EditProps = {
  title: string;
  error: string | null;
  done: string;
  close: string;
  onDone(): void;
  onClose(): void;
  children: ComponentChildren;
  // Debajo de «Listo»: «Quitar».
  after?: ComponentChildren;
};

export const EditSheet = (props: EditProps) => (
  <div class="sheet">
    <button
      type="button"
      class="scrim"
      tabIndex={-1}
      aria-label={props.close}
      onClick={props.onClose}
    />
    <div class="panel" role="dialog" aria-modal="true" aria-label={props.title}>
      <h3>{props.title}</h3>
      {props.children}
      {props.error && (
        <p class="err" role="alert">
          <Icon name="alert" />
          <span>{props.error}</span>
        </p>
      )}
      <div class="stack">
        <button type="button" class="btn primary block" onClick={props.onDone}>
          {props.done}
        </button>
        {props.after}
      </div>
    </div>
  </div>
);
