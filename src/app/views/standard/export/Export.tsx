// Exportar (09 · pantalla 1; maqueta 3, `export`): se abre desde Más. Arriba, qué es y cuánto trae
// («148 compras · 1.206 ítems»); después, qué trae cada hoja y que las copias no van; bajada, su
// nombre; al pie, «Bajar planilla», que mientras se arma dice «Armando la planilla…». Sin compras o
// sin conexión, apagado.
import type { ShellModel } from '../../../modules/app/model.ts';
import { type ExportModel, texts, useExport } from '../../../modules/export/model.ts';
import { SubPage } from '../app/SubPage.tsx';
import { Icon } from '../ui/Icon.tsx';
import './Export.css';

const Sheets = ({ model }: { model: ExportModel }) => (
  <>
    <h2 class="section">{texts.whatItHas}</h2>
    <div class="list">
      <div class="row">
        <span class="main">
          <b>{model.sheets.purchases}</b>
          <small>{texts.purchasesColumns}</small>
        </span>
      </div>
      <div class="row">
        <span class="main">
          <b>{model.sheets.items}</b>
          <small>{texts.itemsColumns}</small>
        </span>
      </div>
    </div>
    <p class="settings-hint">{texts.noCopies}</p>
  </>
);

const Body = ({ model }: { model: ExportModel }) => (
  <>
    <div class="card export-card">
      <span class="lead alone">
        <Icon name="down" />
      </span>
      <div>
        <p class="headline">{texts.headline}</p>
        <p class="counts">{model.counts}</p>
        {model.hasPurchases && <p class="settings-hint">{texts.opens}</p>}
      </div>
    </div>
    {model.hasPurchases && <Sheets model={model} />}
    {model.downloaded && (
      <div class="export-done" role="status">
        <Icon name="check" />
        <span>
          <b>{texts.downloaded}</b>
          <span class="file">{model.downloaded}</span>
        </span>
      </div>
    )}
    <div class="foot">
      <button
        type="button"
        class="btn primary block"
        disabled={!model.canDownload}
        onClick={model.download}
      >
        <Icon name={model.building ? 'load' : 'down'} class={model.building ? 'spin' : ''} />
        {model.building ? texts.building : texts.download}
      </button>
    </div>
  </>
);

export function Export({ shell }: { shell: ShellModel }) {
  const model = useExport();
  return (
    <SubPage
      shell={shell}
      title={texts.screen}
      class="export"
      texts={{ loading: texts.screen, failed: texts.failed }}
      state={model.state}
      retry={model.retry}
    >
      {() => <Body model={model} />}
    </SubPage>
  );
}
