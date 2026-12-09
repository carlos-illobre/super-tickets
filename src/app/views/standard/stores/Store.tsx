// Un comercio (05 · pantalla 2; maqueta 3): su logo o su inicial y su nombre, con sus cadenas debajo si tiene más de una
// (R1.7), su CUIT, y sus sucursales, cada una con cuántas compras y la última; las compras sin
// sucursal, abajo. El nombre se toca para cambiarlo; cada sucursal, para su hoja (R1.3, R2.4).
import type { ShellModel } from '../../../modules/app/model.ts';
import {
  type BranchSheet,
  type StoreModel,
  type StoreView,
  texts,
  useStoreDetail,
} from '../../../modules/stores/model.ts';
import { NameSheet } from '../app/NameSheet.tsx';
import { Icon } from '../ui/Icon.tsx';
import { ChoiceSheet } from '../ui/Sheet.tsx';
import '../purchases/Editing.css';
import { SubPage } from '../app/SubPage.tsx';
import { StoreMark } from '../ui/StoreMark.tsx';
import './Stores.css';

const Body = ({ view, model }: { view: StoreView; model: StoreModel }) => (
  <>
    <div class="list facts">
      <button type="button" class="kv" disabled={!model.canEdit} onClick={model.rename}>
        <span class="k">{texts.name}</span>
        <span class="v named">
          <StoreMark initial={view.mark.initial} color={view.mark.color} />
          <span class="name">
            <span>{view.name}</span>
            {view.chains && <small class="chains">{view.chains}</small>}
          </span>
        </span>
        <Icon name="pen" class="pen" />
      </button>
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
          <button
            key={branch.id}
            type="button"
            class="row"
            disabled={!model.canEdit}
            onClick={() => model.openBranch(branch.id)}
          >
            <span class="main">
              <b>{branch.name}</b>
              <small class="num">{branch.detail}</small>
            </span>
            <Icon name="pen" class="pen" />
          </button>
        ))}
      </div>
    )}
    {view.withoutBranch && <p class="small note">{view.withoutBranch}</p>}
  </>
);

const BranchActions = ({ sheet }: { sheet: BranchSheet }) => (
  <ChoiceSheet title={sheet.title} close={texts.close} onClose={sheet.close}>
    <button type="button" class="btn block" onClick={sheet.rename}>
      <Icon name="pen" />
      {texts.renameBranch}
    </button>
  </ChoiceSheet>
);

const Sheets = ({ model }: { model: StoreModel }) => (
  <>
    {model.sheet && <NameSheet sheet={model.sheet} />}
    {model.branchSheet && <BranchActions sheet={model.branchSheet} />}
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
      after={<Sheets model={model} />}
    >
      {() => <Body view={model.view as StoreView} model={model} />}
    </SubPage>
  );
}
