// Lo que se ve en Configuración cuando algo no se pudo traer: qué pasó y «Reintentar».
import { texts } from '../../../modules/settings/model.ts';
import '../ui/Button.css';
import './Settings.css';

export const LoadFailed = ({ message, retry }: { message: string; retry: () => void }) => (
  <div class="settings-failed">
    <p class="err">{message}</p>
    <button type="button" class="btn small" onClick={retry}>
      {texts.retry}
    </button>
  </div>
);
