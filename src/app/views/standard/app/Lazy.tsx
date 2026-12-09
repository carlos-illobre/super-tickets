// Una pantalla que se baja recién al abrirla (ADR-005): mientras baja, nada; sin conexión, lo dice.
import type { JSX } from 'preact';
import { type ShellModel, texts, useLazy } from '../../../modules/app/model.ts';
import '../ui/List.css';

export type LazyScreen = (props: { shell: ShellModel }) => JSX.Element;

export function Lazy({ load, shell }: { load: () => Promise<LazyScreen>; shell: ShellModel }) {
  const Screen = useLazy(load);
  if (Screen === 'offline')
    return (
      <main class="empty">
        <p>{texts.screenOffline}</p>
      </main>
    );
  return Screen ? <Screen shell={shell} /> : null;
}
