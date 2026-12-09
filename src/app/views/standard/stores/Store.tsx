// Un comercio (05 · pantalla 2; maqueta 3): su logo o su inicial y su nombre, con sus cadenas debajo si tiene más de una
// (R1.7), su CUIT, y sus sucursales, cada una con cuántas compras y la última; las compras sin
// sucursal, abajo.
import type { ShellModel } from '../../../modules/app/model.ts';
import { type StoreView, texts, useStoreDetail } from '../../../modules/stores/model.ts';
import { SubPage } from '../app/SubPage.tsx';
import { StoreMark } from '../ui/StoreMark.tsx';
import './Stores.css';

const Body = ({ view }: { view: StoreView }) => (
  <>
    <div class="list facts">
      <div class="kv">
        <span class="k">{texts.name}</span>
        <span class="v named">
          <StoreMark initial={view.mark.initial} color={view.mark.color} />
          <span class="name">
            <span>{view.name}</span>
            {view.chains && <small class="chains">{view.chains}</small>}
          </span>
        </span>
      </div>
      <div class="kv">
        <span class="k">{texts.taxId}</span>
        <span class="v num">{view.taxId}</span>
      </div>
    </div>
    <h2 class="sec">{texts.branches}</h2>
    {view.noBranches ? (
      <p class="small note">{view.noBranches}</p>
    ) : (
      <div class="list branches">
        {view.branches.map((branch) => (
          <div key={branch.id} class="row">
            <span class="main">
              <b>{branch.name}</b>
              <small class="num">{branch.detail}</small>
            </span>
          </div>
        ))}
      </div>
    )}
    {view.withoutBranch && <p class="small note">{view.withoutBranch}</p>}
  </>
);

export function Store({ shell }: { shell: ShellModel }) {
  const model = useStoreDetail();
  return (
    <SubPage
      shell={shell}
      title={model.view?.name ?? texts.store}
      class="store"
      texts={{ loading: texts.storeLoading, failed: texts.storeFailed, gone: texts.storeGone }}
      state={model.state}
      retry={model.retry}
    >
      {() => <Body view={model.view as StoreView} />}
    </SubPage>
  );
}
