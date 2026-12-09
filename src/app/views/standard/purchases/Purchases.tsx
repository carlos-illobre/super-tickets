// La lista de las compras (04 · pantalla 1; maqueta 3): el mes con las flechas para el anterior y el
// siguiente, cuántas compras y su total; cada compra con la marca del comercio, la sucursal, «no
// cierra por» si no cierra, el total y cuándo. Sin ninguna compra, «Cargar ticket».
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type MonthView,
  type PurchaseRowView,
  type PurchasesModel,
  texts,
  usePurchases,
} from '../../../modules/purchases/model.ts';
import { TicketArt } from '../app/TicketArt.tsx';
import { UploadButton } from '../receipt-upload/UploadButton.tsx';
import { Icon } from '../ui/Icon.tsx';
import { MonthNav } from '../ui/MonthNav.tsx';
import { StoreMark } from '../ui/StoreMark.tsx';
import '../settings/Settings.css';
import '../ui/List.css';
import './Purchases.css';

const Row = ({ row, open }: { row: PurchaseRowView; open: (id: string) => void }) => (
  <button type="button" class="row" onClick={() => open(row.id)}>
    <StoreMark initial={row.initial} color={row.color} />
    <span class="main">
      <b>{row.store}</b>
      <small>{row.branch}</small>
      {row.notBalanced && (
        <span class="tag warn">
          <Icon name="alert" />
          {row.notBalanced}
        </span>
      )}
    </span>
    <span class="end">
      <b class="num">{row.total}</b>
      <small class="num">{row.when}</small>
    </span>
  </button>
);

const Month = ({ view, model }: { view: MonthView; model: PurchasesModel }) => (
  <>
    <MonthNav
      title={view.title}
      summary={view.summary}
      canGoPrevious={view.canGoPrevious}
      canGoNext={view.canGoNext}
      previous={model.previous}
      next={model.next}
    />
    {view.empty ? (
      <div class="empty">
        <p>{view.empty}</p>
      </div>
    ) : (
      <div class="list">
        {view.rows.map((row) => (
          <Row key={row.id} row={row} open={model.open} />
        ))}
      </div>
    )}
  </>
);

function Content({ model }: { model: PurchasesModel }) {
  if (model.state === 'loading')
    return <div class="list purchases-skeleton" role="status" aria-label={texts.listLoading} />;
  if (model.state === 'failed')
    return (
      <div class="empty">
        <p>{texts.listFailed}</p>
        <button type="button" class="btn" onClick={model.retry}>
          {appTexts.retry}
        </button>
      </div>
    );
  if (model.state === 'none')
    return (
      <div class="empty">
        <TicketArt />
        <p>{texts.noPurchases}</p>
        <UploadButton canUpload={model.canUpload} upload={model.upload} />
      </div>
    );
  return <Month view={model.view as MonthView} model={model} />;
}

// Desde Gastos (07 · R1.4) se abre con «Volver»; desde el menú, con el título grande.
const Title = ({ shell }: { shell: ShellModel }) =>
  shell.tab === 'spending' ? (
    <header class="sub-header">
      <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
        <Icon name="back" />
      </button>
      <h1>{texts.list}</h1>
    </header>
  ) : (
    <h1 class="screen-title">{texts.list}</h1>
  );

export function Purchases({ shell }: { shell: ShellModel }) {
  const model = usePurchases();
  return (
    <main aria-label={texts.list} class="purchases">
      <Title shell={shell} />
      <Content model={model} />
    </main>
  );
}
