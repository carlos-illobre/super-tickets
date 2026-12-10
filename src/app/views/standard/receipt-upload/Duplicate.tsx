// Un ticket repetido (03 · pantalla 4; maqueta 3): «Ya cargaste este ticket», la compra guardada y el
// ticket nuevo lado a lado (el comercio con su marca chica), «Ver la anterior» y, al pie, «Descartar
// el nuevo» y «Reemplazar».
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type DuplicateModel,
  type DuplicateView,
  duplicateTexts as texts,
  useDuplicate,
} from '../../../modules/receipt-upload/duplicate/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { NotReady } from '../ui/NotReady.tsx';
import { StoreMark } from '../ui/StoreMark.tsx';
import '../ui/Button.css';
import '../ui/List.css';
import '../purchases/Purchase.css';
import './Review.css';
import './Duplicate.css';

const Body = ({ view, model }: { view: DuplicateView; model: DuplicateModel }) => (
  <>
    <div class="status" role="status">
      <Icon name="dup" />
      <div>
        <b>{texts.headline}</b>
        {view.summary}
      </div>
    </div>
    <div class="list">
      <div class="vs">
        <span class="h">{texts.previous}</span>
        <span class="h">{texts.next}</span>
        {view.rows.map((row, index) => (
          <div key={row.label} class="pair">
            <span class="k">{row.label}</span>
            <span class="v">
              {index === 0 && view.marks.previous && <StoreMark {...view.marks.previous} small />}
              {row.previous}
            </span>
            <span class={row.unread ? 'v na' : row.differs ? 'v dif' : 'v'}>
              {index === 0 && view.marks.next && <StoreMark {...view.marks.next} small />}
              {row.next}
            </span>
          </div>
        ))}
      </div>
      {view.seePrevious && (
        <button type="button" class="row" onClick={model.seePrevious}>
          <span class="main">
            <b class="see">{view.seePrevious}</b>
          </span>
          <Icon name="chev" class="chev" />
        </button>
      )}
    </div>
    {view.byQr && <p class="hint">{texts.byQr}</p>}
    <p class="hint">{texts.howItWorks}</p>
  </>
);

function Content({ model }: { model: DuplicateModel }) {
  if (model.state === 'ready') return <Body view={model.view as DuplicateView} model={model} />;
  return <NotReady state={model.state} texts={texts} retry={model.retry} />;
}

export function Duplicate({ shell }: { shell: ShellModel }) {
  const model = useDuplicate();
  return (
    <main aria-label={texts.screen} class="purchase review duplicate">
      <header class="sub-header">
        <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
          <Icon name="back" />
        </button>
        <h1>{texts.screen}</h1>
      </header>
      <Content model={model} />
      {model.state === 'ready' && (
        <div class="foot">
          {!model.canAct && <p class="hint">{texts.offline}</p>}
          <div class="btns">
            <button type="button" class="btn" disabled={!model.canAct} onClick={model.discardNew}>
              {texts.discardNew}
            </button>
            <button
              type="button"
              class="btn primary"
              disabled={!model.canAct}
              onClick={model.replace}
            >
              {texts.replace}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
