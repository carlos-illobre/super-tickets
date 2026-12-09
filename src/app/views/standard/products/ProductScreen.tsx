// Una pantalla de un producto (06 · pantalla 2 y «Unir con otro»; maqueta 3): «Volver» y el título
// arriba, y lo que muestra cuando llegó; mientras tanto, dónde va a aparecer, que no se pudo traer
// (con «Reintentar») o que el producto ya no existe.
import type { ComponentChildren } from 'preact';
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import { texts } from '../../../modules/products/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../purchases/Purchase.css';
import '../settings/Settings.css';
import '../ui/Button.css';
import '../ui/List.css';
import '../ui/Section.css';
import './Products.css';
import './Product.css';

type Props = {
  shell: ShellModel;
  title: string;
  loading: string;
  state: 'loading' | 'failed' | 'gone' | 'ready';
  retry: () => void;
  children: () => ComponentChildren;
  // Lo que va fuera de la pantalla: la hoja del nombre.
  after?: ComponentChildren;
};

function Content(props: Props) {
  if (props.state === 'ready') return <>{props.children()}</>;
  if (props.state === 'loading')
    return <div class="list purchase-skeleton" role="status" aria-label={props.loading} />;
  return (
    <div class="purchase-empty">
      <p>{props.state === 'gone' ? texts.productGone : texts.productFailed}</p>
      {props.state === 'failed' && (
        <button type="button" class="btn" onClick={props.retry}>
          {texts.retry}
        </button>
      )}
    </div>
  );
}

export const ProductScreen = (props: Props) => (
  <main aria-label={props.title} class="purchase products product">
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
