// Una pantalla que se abre desde Gastos (07 · pantalla 2; maqueta 3): «Volver» y el título arriba, y lo
// que muestra cuando llegó; mientras tanto, dónde va a aparecer o que no se pudo traer.
import type { ComponentChildren } from 'preact';
import { texts } from '../../../modules/analysis/model.ts';
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { Status } from './Status.tsx';
import '../settings/Settings.css';
import '../ui/List.css';
import '../ui/Section.css';
import './SpendingCard.css';
import './Inflation.css';

type Props = {
  shell: ShellModel;
  title: string;
  state: 'loading' | 'failed' | 'ready';
  retry: () => void;
  children: () => ComponentChildren;
};

export const SubScreen = ({ shell, title, state, retry, children }: Props) => (
  <main aria-label={title} class="inflation">
    <header class="sub-header">
      <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
        <Icon name="back" />
      </button>
      <h1>{title}</h1>
    </header>
    {state === 'ready' ? (
      children()
    ) : (
      <Status
        state={state}
        loading={texts.inflationLoading}
        failed={texts.inflationFailed}
        retry={retry}
      />
    )}
  </main>
);
