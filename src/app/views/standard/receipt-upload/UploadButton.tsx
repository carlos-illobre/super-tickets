// «Cargar ticket» (03 · R1.1; maqueta 3): grande en Inicio, común en Compras vacía; apagado sin
// conexión, con lo que hace falta debajo (00 · R2.1).
import { texts } from '../../../modules/receipt-upload/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../ui/Button.css';
import './UploadButton.css';

type Props = { canUpload: boolean; upload: () => void; big?: boolean };

export const UploadButton = ({ canUpload, upload, big = false }: Props) => (
  <>
    <button
      type="button"
      class={big ? 'btn primary big block' : 'btn primary'}
      disabled={!canUpload}
      onClick={upload}
    >
      <Icon name="camera" />
      {texts.upload}
    </button>
    {canUpload ? null : <p class="hint">{texts.uploadNeedsConnection}</p>}
  </>
);
