// Comercios (05 · pantalla 1; maqueta 3): se abre desde Más; cada comercio con su logo o su inicial,
// cuántas compras y la fecha de la última. Sin ninguno, «Cargar ticket».
import type { ShellModel } from '../../../modules/app/model.ts';
import { type StoresModel, texts, useStores } from '../../../modules/stores/model.ts';
import { SubPage } from '../app/SubPage.tsx';
import { TicketArt } from '../app/TicketArt.tsx';
import { UploadButton } from '../receipt-upload/UploadButton.tsx';
import { Icon } from '../ui/Icon.tsx';
import { StoreMark } from '../ui/StoreMark.tsx';

const List = ({ model }: { model: StoresModel }) =>
  model.rows.length === 0 ? (
    <div class="empty">
      <TicketArt />
      <p>{texts.none}</p>
      <UploadButton canUpload={model.canUpload} upload={model.upload} />
    </div>
  ) : (
    <div class="list">
      {model.rows.map((row) => (
        <button key={row.id} type="button" class="row" onClick={() => model.open(row.id)}>
          <StoreMark initial={row.mark.initial} color={row.mark.color} />
          <span class="main">
            <b>{row.name}</b>
            <small class="num">{row.detail}</small>
          </span>
          <Icon name="chev" class="chev" />
        </button>
      ))}
    </div>
  );

export function Stores({ shell }: { shell: ShellModel }) {
  const model = useStores();
  return (
    <SubPage
      shell={shell}
      title={texts.screen}
      class="stores"
      texts={{ loading: texts.loading, failed: texts.failed }}
      state={model.state}
      retry={model.retry}
    >
      {() => <List model={model} />}
    </SubPage>
  );
}
