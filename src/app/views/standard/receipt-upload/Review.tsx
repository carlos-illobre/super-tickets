// Revisar un ticket (03 · pantalla 3; maqueta 3): la misma pantalla que el detalle de una compra,
// con la cuenta completa arriba, las etiquetas que llevan a cada dato, los datos y los renglones que
// se tocan para corregirlos, los descuentos sobre la compra entera, los totales y «Ver foto».
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type ReviewModel,
  type ReviewView,
  reviewTexts as texts,
  useReview,
} from '../../../modules/receipt-upload/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { ImageViewer } from '../ui/ImageViewer.tsx';
import { Discounts, Facts, Lines, Totals } from './ReviewParts.tsx';
import { ReviewSheet } from './ReviewSheet.tsx';
import '../settings/Settings.css';
import '../ui/Button.css';
import '../ui/List.css';
import '../ui/Section.css';
import '../purchases/Purchase.css';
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
    <Facts view={view} model={model} />
    <Lines view={view} model={model} />
    <Discounts view={view} model={model} />
    <Totals view={view} model={model} />
  </>
);

function Content({ model }: { model: ReviewModel }) {
  if (model.state === 'loading')
    return <div class="list purchase-skeleton" role="status" aria-label={texts.loading} />;
  if (model.state === 'ready') return <Body view={model.view as ReviewView} model={model} />;
  return (
    <div class="purchase-empty">
      <p>{model.state === 'missing' ? texts.missing : texts.failed}</p>
      {model.state === 'failed' && (
        <button type="button" class="btn" onClick={model.retry}>
          {texts.retry}
        </button>
      )}
    </div>
  );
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
    </main>
  );
}
