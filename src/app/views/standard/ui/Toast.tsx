// El aviso al pie (00 · R3.5; maqueta 3): el texto, el botón si tiene («Deshacer») y la barra que se
// achica mientras dura. El de guardado lleva la marca chica del comercio al lado de su nombre
// (05 · R1.6): se baja aparte, para no sumarle peso al arranque (ADR-005).
import { type ShellModel, useLazy } from '../../../modules/app/model.ts';
import './Toast.css';

type Shown = NonNullable<ShellModel['notice']>;
type Mark = NonNullable<Shown['extra']>['mark'];

// Del detalle de la compra, que es lo que abre «Ver».
const loadMark = () => import('../purchases/Purchase.tsx').then((loaded) => loaded.SmallMark);

function LazyMark({ mark }: { mark: Mark }) {
  const SmallMark = useLazy(loadMark);
  return SmallMark && SmallMark !== 'offline' ? <SmallMark mark={mark} /> : null;
}

const Text = ({ notice }: { notice: Shown }) =>
  notice.extra ? (
    <span>
      {notice.extra.lead}
      <LazyMark mark={notice.extra.mark} />
      {notice.text.slice(notice.extra.lead.length)}
    </span>
  ) : (
    <span>{notice.text}</span>
  );

export const Toast = ({ shell }: { shell: ShellModel }) =>
  shell.notice ? (
    <div class="toast" role="status" key={shell.notice.id}>
      <Text notice={shell.notice} />
      {shell.notice.action && (
        <button type="button" onClick={shell.act}>
          {shell.notice.action.label}
        </button>
      )}
      <i class={`toast-bar toast-${shell.notice.ms}`} />
    </div>
  ) : null;
