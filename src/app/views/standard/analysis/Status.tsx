// Mientras se trae una pantalla del análisis, dónde va a aparecer; si no se pudo, lo dice con
// «Reintentar».
import { texts } from '../../../modules/analysis/model.ts';
import '../ui/List.css';
import './Status.css';

type Props = { state: 'loading' | 'failed'; loading: string; failed: string; retry: () => void };

export const Status = ({ state, loading, failed, retry }: Props) =>
  state === 'loading' ? (
    <div class="card analysis-skeleton" role="status" aria-label={loading} />
  ) : (
    <div class="empty">
      <p>{failed}</p>
      <button type="button" class="btn" onClick={retry}>
        {texts.retry}
      </button>
    </div>
  );
