// Una pantalla que se abre desde otra y solo se trae (un producto, unir con otro, Comercios y un comercio; maqueta
// 3): «Volver» y el título arriba, y lo que muestra cuando llegó; mientras tanto, dónde va a aparecer,
// que no se pudo traer (con «Reintentar») o que ya no existe.
import type { ComponentChildren } from 'preact';
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../purchases/Purchase.css';
import '../settings/Settings.css';
import '../ui/Button.css';
import '../ui/List.css';
import '../ui/Section.css';

type Props = {
  shell: ShellModel;
  title: string;
  // La clase de la pantalla, para su estilo.
  class: string;
  // Lo que dice mientras carga, si no se pudo traer y si ya no existe (una lista no deja de existir).
  texts: { loading: string; failed: string; gone?: string };
  state: 'loading' | 'failed' | 'gone' | 'ready';
  retry: () => void;
  children: () => ComponentChildren;
  // Lo que va fuera de la pantalla: la hoja del nombre.
  after?: ComponentChildren;
};

function Content(props: Props) {
  if (props.state === 'ready') return <>{props.children()}</>;
  if (props.state === 'loading')
    return <div class="list purchase-skeleton" role="status" aria-label={props.texts.loading} />;
  return (
    <div class="purchase-empty">
      <p>{props.state === 'gone' ? props.texts.gone : props.texts.failed}</p>
      {props.state === 'failed' && (
        <button type="button" class="btn" onClick={props.retry}>
          {appTexts.retry}
        </button>
      )}
    </div>
  );
}

export const SubPage = (props: Props) => (
  <main aria-label={props.title} class={`purchase ${props.class}`}>
    <header class="sub-header">
      <button
        type="button"
        class="icon-button"
        aria-label={appTexts.back}
        onClick={props.shell.back}
      >
        <Icon name="back" />
      </button>
      <h1>{props.title}</h1>
    </header>
    <Content {...props} />
    {props.after}
  </main>
);
