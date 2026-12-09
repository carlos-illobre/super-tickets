// «Unir con otro» (06 · R3; maqueta 3, `merge`): qué elegir, la caja para buscar en el comercio y los
// productos sin código de barras de ese comercio; elegir uno pide confirmación (00 · R3.6).
import type { ShellModel } from '../../../modules/app/model.ts';
import {
  type MergeModel,
  type MergeView,
  texts,
  useMerge,
} from '../../../modules/products/model.ts';
import { SubPage } from '../app/SubPage.tsx';
import { ConfirmSheet } from '../ui/Sheet.tsx';
import { ProductRow } from './ProductRow.tsx';
import { SearchArt } from './SearchArt.tsx';
import { SearchBox } from './SearchBox.tsx';
import './Products.css';
import './Product.css';

const Body = ({ view, model }: { view: MergeView; model: MergeModel }) => (
  <>
    <p class="small intro">{view.intro}</p>
    <SearchBox
      value={model.query}
      placeholder={view.searchPlaceholder}
      label={texts.search}
      clearLabel={texts.clear}
      onInput={model.search}
      onClear={model.clear}
    />
    {view.empty === null ? (
      <div class="list">
        {view.rows.map((row) => (
          <ProductRow key={row.id} row={row} open={model.choose} disabled={!model.canMerge} />
        ))}
      </div>
    ) : (
      <div class="empty">
        <SearchArt />
        <p>{view.empty}</p>
      </div>
    )}
    {view.asking && (
      <ConfirmSheet
        question={view.asking.question}
        detail={view.asking.detail}
        confirm={texts.mergeConfirm}
        cancel={texts.cancel}
        onConfirm={model.confirm}
        onCancel={model.cancel}
      />
    )}
  </>
);

export function Merge({ shell }: { shell: ShellModel }) {
  const model = useMerge();
  return (
    <SubPage
      shell={shell}
      title={texts.merge}
      class="products product"
      texts={{ loading: texts.mergeLoading, failed: texts.productFailed, gone: texts.productGone }}
      state={model.state}
      retry={model.retry}
    >
      {() => <Body view={model.view as MergeView} model={model} />}
    </SubPage>
  );
}
