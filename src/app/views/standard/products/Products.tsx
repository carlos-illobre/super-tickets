// Productos (06 · pantalla 1; maqueta 3): la caja para buscar, que busca mientras se escribe, y los
// productos, cada uno con su comercio y cuántas veces se compró, y su último precio por unidad o por
// kilo. Sin ninguno, «Cargar ticket»; sin resultados, lo dice.
import { texts as appTexts } from '../../../modules/app/model.ts';
import {
  type ProductRowView,
  type ProductsModel,
  texts,
  useProducts,
} from '../../../modules/products/model.ts';
import { TicketArt } from '../app/TicketArt.tsx';
import { UploadButton } from '../receipt-upload/UploadButton.tsx';
import { SearchArt } from './SearchArt.tsx';
import { SearchBox } from './SearchBox.tsx';
import '../settings/Settings.css';
import '../ui/List.css';
import './Products.css';

const Row = ({ row, open }: { row: ProductRowView; open: (id: string) => void }) => (
  <button type="button" class="row" onClick={() => open(row.id)}>
    <span class="main">
      <b>{row.name}</b>
      <small>{row.detail}</small>
    </span>
    <span class="end">
      <b class="num">{row.price}</b>
      <small>{row.per}</small>
    </span>
  </button>
);

function Results({ model }: { model: ProductsModel }) {
  if (model.state === 'loading')
    return <div class="list products-skeleton" role="status" aria-label={texts.loading} />;
  if (model.state === 'failed')
    return (
      <div class="empty">
        <p>{texts.failed}</p>
        <button type="button" class="btn" onClick={model.retry}>
          {appTexts.retry}
        </button>
      </div>
    );
  if (model.empty !== null)
    return (
      <div class="empty">
        <SearchArt />
        <p>{model.empty}</p>
      </div>
    );
  return (
    <div class="list">
      {model.rows.map((row) => (
        <Row key={row.id} row={row} open={model.open} />
      ))}
    </div>
  );
}

export function Products() {
  const model = useProducts();
  return (
    <main aria-label={texts.screen} class="products">
      <h1 class="screen-title">{texts.screen}</h1>
      {model.state === 'none' ? (
        <div class="empty">
          <TicketArt />
          <p>{texts.none}</p>
          <UploadButton canUpload={model.canUpload} upload={model.upload} />
        </div>
      ) : (
        <>
          <SearchBox
            value={model.query}
            placeholder={texts.searchPlaceholder}
            label={texts.search}
            clearLabel={texts.clear}
            onInput={model.search}
            onClear={model.clear}
          />
          <Results model={model} />
        </>
      )}
    </main>
  );
}
