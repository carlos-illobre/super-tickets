// Revisar un ticket (03 · pantalla 3; maqueta 3): la misma pantalla que el detalle de una compra,
// con la cuenta completa arriba, las etiquetas que llevan a cada dato, los datos y los renglones que
// se tocan para corregirlos, los descuentos sobre la compra entera, los totales y «Ver foto».
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  texts as cardTexts,
  type FieldName,
  type FinishModel,
  type ReviewModel,
  type ReviewView,
  reviewTexts as texts,
  useReview,
} from '../../../modules/receipt-upload/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { ImageViewer } from '../ui/ImageViewer.tsx';
import { NotReady } from '../ui/NotReady.tsx';
import { ConfirmSheet } from '../ui/Sheet.tsx';
import { Discounts, Facts, Lines, Totals } from './ReviewParts.tsx';
import { ReviewSheet } from './ReviewSheet.tsx';
import { StorePicker } from './StorePicker.tsx';
import '../settings/Settings.css';
import '../ui/Button.css';
import '../ui/List.css';
import '../ui/Section.css';
import '../purchases/Purchase.css';
import '../purchases/Editing.css';
import './Review.css';

// Una etiqueta lleva a su dato y lo resalta un momento (R4.2, E47).
function goTo(target: string) {
  const element = document.getElementById(target) as HTMLElement;
  element.scrollIntoView({ block: 'center', behavior: 'smooth' });
  for (const lit of document.querySelectorAll('.hl')) lit.classList.remove('hl');
  void element.offsetWidth;
  element.classList.add('hl');
}

const Account = ({ view }: { view: ReviewView }) => (
  <section class={view.clean ? 'acct ok' : 'acct'} aria-label={view.title}>
    <p class="t">
      <Icon name={view.clean ? 'check' : 'alert'} />
      {view.title}
    </p>
    <dl>
      {view.account.map((line) => (
        <div key={line.label} class={line.sum ? 'ln sum' : 'ln'}>
          <dt class="l">{line.label}</dt>
          <dd class="num">{line.value}</dd>
        </div>
      ))}
    </dl>
    {view.why && <p class="why">{view.why}</p>}
    {view.chips.length > 0 ? (
      <div class="chips">
        {view.chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            class={chip.neutral ? 'chip neutral' : 'chip'}
            onClick={() => goTo(chip.target)}
          >
            {chip.label}
            <Icon name="chev" />
          </button>
        ))}
      </div>
    ) : (
      view.clean && <p class="why">{texts.canSave}</p>
    )}
  </section>
);

const Body = ({ view, model }: { view: ReviewView; model: ReviewModel }) => (
  <>
    <Account view={view} />
    <Facts
      facts={view.facts}
      canEdit={model.canEdit}
      edit={(field) =>
        field === 'store'
          ? model.pickStore()
          : model.edit({ kind: 'field', field: field as FieldName })
      }
    />
    <Lines
      title={texts.lines}
      add={texts.addLine}
      none={texts.noLines}
      lines={view.lines}
      canEdit={model.canEdit}
      edit={(index) => model.edit({ kind: 'line', index })}
    />
    <Discounts
      discounts={view.purchaseDiscounts}
      canEdit={model.canEdit}
      edit={(index) => model.edit({ kind: 'discount', index })}
    />
    <Totals
      totals={view.totals}
      total={view.total}
      canEdit={model.canEdit}
      edit={() => model.edit({ kind: 'field', field: 'totalCents' })}
    />
  </>
);

// El pie: lo que falta para guardar, «Descartar» y «Guardar» (R4.4–R4.7).
const Foot = ({ finish, canEdit }: { finish: FinishModel; canEdit: boolean }) => (
  <div class="foot">
    {finish.missing.length > 0 && (
      <p class="err" role="alert">
        <Icon name="alert" />
        <span>{finish.missing.join(' · ')}</span>
      </p>
    )}
    {!canEdit && <p class="hint">{texts.offline}</p>}
    <div class="btns">
      <button type="button" class="btn" disabled={!canEdit} onClick={finish.askDiscard}>
        {cardTexts.discard}
      </button>
      <button type="button" class="btn primary" disabled={!canEdit} onClick={finish.save}>
        {texts.save}
      </button>
    </div>
  </div>
);

function Content({ model }: { model: ReviewModel }) {
  if (model.state === 'ready') return <Body view={model.view as ReviewView} model={model} />;
  return <NotReady state={model.state} texts={texts} retry={model.retry} />;
}

export function Review({ shell }: { shell: ShellModel }) {
  const model = useReview();
  return (
    <main aria-label={texts.screen} class="purchase review">
      <header class="sub-header">
        <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
          <Icon name="back" />
        </button>
        <h1>{texts.screen}</h1>
        {model.canSeePhoto && (
          <button type="button" class="link-btn see-photo" onClick={model.photo.open}>
            <Icon name="img" />
            {texts.seePhoto}
          </button>
        )}
      </header>
      <Content model={model} />
      {model.state === 'ready' && <Foot finish={model.finish} canEdit={model.canEdit} />}
      <ImageViewer
        model={model.photo}
        texts={{
          title: texts.photo,
          alt: texts.photoAlt,
          note: texts.photoNote,
          failed: texts.photoFailed,
          close: texts.close,
          zoomOut: texts.zoomOut,
          zoomIn: texts.zoomIn,
        }}
      />
      {model.sheet && <ReviewSheet sheet={model.sheet} />}
      {model.stores && <StorePicker picker={model.stores} />}
      {model.finish.confirming && (
        <ConfirmSheet
          question={cardTexts.discardQuestion}
          detail={cardTexts.discardDetail}
          confirm={cardTexts.discard}
          cancel={cardTexts.discardCancel}
          onConfirm={model.finish.confirmDiscard}
          onCancel={model.finish.cancelDiscard}
        />
      )}
    </main>
  );
}
