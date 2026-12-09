// La hoja de una sucursal (05 · R2.4, R2.5; maqueta 3): «Cambiar nombre» y «Unir con otra sucursal»;
// unir pide la otra, después el nombre que queda y la confirmación con la consecuencia.
import { type BranchSheet, texts } from '../../../modules/stores/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { ChoiceSheet, Panel } from '../ui/Sheet.tsx';
import '../ui/List.css';
import './Stores.css';

type Step<S extends BranchSheet['step']> = { sheet: Extract<BranchSheet, { step: S }> };

const Menu = ({ sheet }: Step<'menu'>) => (
  <ChoiceSheet title={sheet.title} close={texts.close} onClose={sheet.close}>
    <button type="button" class="btn block" onClick={sheet.rename}>
      <Icon name="pen" />
      {texts.renameBranch}
    </button>
    {sheet.merge && (
      <button type="button" class="btn block" onClick={sheet.merge}>
        <Icon name="link" />
        {texts.mergeBranch}
      </button>
    )}
  </ChoiceSheet>
);

const Choose = ({ sheet }: Step<'choose'>) => (
  <Panel title={sheet.title} close={texts.close} onClose={sheet.close}>
    <p class="q">{sheet.question}</p>
    <div class="list">
      {sheet.others.map((other) => (
        <button key={other.id} type="button" class="row" onClick={() => sheet.choose(other.id)}>
          <span class="main">
            <b>{other.name}</b>
          </span>
          <Icon name="chev" class="chev" />
        </button>
      ))}
    </div>
  </Panel>
);

const Confirm = ({ sheet }: Step<'confirm'>) => (
  <Panel title={sheet.title} close={texts.cancel} onClose={sheet.close}>
    <fieldset class="names">
      <legend class="q">{texts.mergeKeep}</legend>
      {sheet.names.map((each) => (
        <label key={each.name} class={each.chosen ? 'radio on' : 'radio'}>
          <input type="radio" name="keep" checked={each.chosen} onChange={each.choose} />
          <i />
          <span>{each.name}</span>
        </label>
      ))}
    </fieldset>
    <p class="q consequence">
      <b>{sheet.consequence}</b> {texts.mergeForever}
    </p>
    <div class="stack">
      <button type="button" class="btn danger block" onClick={sheet.confirm}>
        {texts.merge}
      </button>
      <button type="button" class="btn block" onClick={sheet.close}>
        {texts.cancel}
      </button>
    </div>
  </Panel>
);

export function BranchSheetView({ sheet }: { sheet: BranchSheet }) {
  if (sheet.step === 'menu') return <Menu sheet={sheet} />;
  if (sheet.step === 'choose') return <Choose sheet={sheet} />;
  return <Confirm sheet={sheet} />;
}
