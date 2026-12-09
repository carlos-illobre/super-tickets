// El aviso al pie (00 · R3.5; maqueta 3): el texto, el botón si tiene («Deshacer») y la barra que se
// achica mientras dura.
import type { ShellModel } from '../../../modules/app/model.ts';
import './Toast.css';

export const Toast = ({ shell }: { shell: ShellModel }) =>
  shell.notice ? (
    <div class="toast" role="status" key={shell.notice.id}>
      <span>{shell.notice.text}</span>
      {shell.notice.action && (
        <button type="button" onClick={shell.act}>
          {shell.notice.action.label}
        </button>
      )}
      <i class={`toast-bar toast-${shell.notice.ms}`} />
    </div>
  ) : null;
