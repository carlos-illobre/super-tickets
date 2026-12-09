// De dónde sale la inflación de un mes (07 · pantalla 2, R2.8; maqueta 3): el mes con sus flechas y
// contra cuál se compara, la inflación en grande con su cobertura y los productos que entraron, primero
// el que más aportó, con su precio en los dos meses y su variación. Sin productos para comparar, lo
// dice. Tocar un producto abre su evolución del precio (06 · pantalla 2).

import {
  type InflationSourceModel,
  type InflationSourceView,
  texts,
  useInflationSource,
} from '../../../modules/analysis/model.ts';
import type { ShellModel } from '../../../modules/app/model.ts';
import { MonthNav } from '../ui/MonthNav.tsx';
import { SubScreen } from './SubScreen.tsx';

const Products = ({ view, model }: { view: InflationSourceView; model: InflationSourceModel }) => (
  <>
    <div class="card spend">
      <div class="amt num">{view.value}</div>
      <p>
        {texts.sourceCoverage[0]}
        <b>{view.coverage}</b>
        {texts.sourceCoverage[1]}
      </p>
    </div>
    <h2 class="sec">{texts.products}</h2>
    <div class="list">
      {view.products.map((product) => (
        <button
          key={product.id}
          type="button"
          class="row"
          onClick={() => model.openProduct(product.id)}
        >
          <span class="main">
            <b>{product.name}</b>
            <small class="num">{product.prices}</small>
          </span>
          <span class="end">
            <b class="num">{product.change}</b>
          </span>
        </button>
      ))}
    </div>
  </>
);

const Month = ({ view, model }: { view: InflationSourceView; model: InflationSourceModel }) => (
  <>
    <MonthNav {...view} previous={model.previous} next={model.next} />
    {view.empty === null ? (
      <Products view={view} model={model} />
    ) : (
      <div class="empty">
        <p>{view.empty}</p>
      </div>
    )}
  </>
);

export function InflationSource({ shell }: { shell: ShellModel }) {
  const model = useInflationSource();
  return (
    <SubScreen shell={shell} title={texts.inflation} state={model.state} retry={model.retry}>
      {() => <Month view={model.view as InflationSourceView} model={model} />}
    </SubScreen>
  );
}
