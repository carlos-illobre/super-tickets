// Las hojas que suben desde abajo (maqueta 3). La de confirmar lo que no se recupera (00 · R3.6): la
// pregunta, lo que se pierde, el botón de peligro y «Cancelar»; tocar afuera es cancelar. La de
// cambiar algo: el título, los campos, el error si lo escrito no sirve, «Listo» y lo que venga
// después; tocar afuera la cierra sin cambiar nada. La de elegir qué hacer con algo: su nombre y las
// acciones; tocar afuera la cierra.
import type { ComponentChildren } from 'preact';
import { Icon } from './Icon.tsx';
import './Sheet.css';

// El fondo, que cierra al tocarlo, y el panel con su título; lo demás lo pone cada hoja.
type PanelProps = { title: string; close: string; onClose(): void; children: ComponentChildren };

export const Panel = (props: PanelProps) => (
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
    </div>
  </div>
);

type ConfirmProps = {
  question: string;
  detail: string;
  confirm: string;
  cancel: string;
  onConfirm(): void;
  onCancel(): void;
};

export const ConfirmSheet = (props: ConfirmProps) => (
  <Panel title={props.question} close={props.cancel} onClose={props.onCancel}>
    <p class="q">{props.detail}</p>
    <div class="stack">
      <button type="button" class="btn danger block" onClick={props.onConfirm}>
        {props.confirm}
      </button>
      <button type="button" class="btn block" onClick={props.onCancel}>
        {props.cancel}
      </button>
    </div>
  </Panel>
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
  <Panel title={props.title} close={props.close} onClose={props.onClose}>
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
  </Panel>
);

// Las acciones, una debajo de la otra.
export const ChoiceSheet = (props: PanelProps) => (
  <Panel {...props}>
    <div class="stack">{props.children}</div>
  </Panel>
);
