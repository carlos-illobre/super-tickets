// La hoja de un servicio (08 · pantalla 3; maqueta 3): qué es, cada dato con de dónde sale (las
// claves vacías, con cómo termina la que vale), el modelo para elegir en la IA, «Borrar» la clave
// guardada, el resultado de «Probar», el error de guardar, «Probar» y «Guardar». Encima, si hace
// falta, la confirmación con Google.
import {
  type ConfirmModel,
  type ServiceField,
  type ServiceSheetModel,
  servicesTexts as texts,
} from '../../../modules/settings/services/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { Panel } from '../ui/Sheet.tsx';
import '../ui/Button.css';
import '../receipt-upload/ReviewSheet.css';

const Field = ({ field }: { field: ServiceField }) => (
  <div class="service-field">
    <label class="f" for={`service-${field.id}`}>
      {field.label}
    </label>
    <div class={field.error ? 'field bad' : 'field'}>
      {field.secret ? (
        <input
          class="inp"
          id={`service-${field.id}`}
          type="password"
          placeholder={texts.secretPlaceholder}
          value={field.value}
          autoComplete="off"
          onInput={(event) => field.set(event.currentTarget.value)}
        />
      ) : (
        <input
          class="inp mono"
          id={`service-${field.id}`}
          value={field.value}
          autoComplete="off"
          onInput={(event) => field.set(event.currentTarget.value)}
        />
      )}
    </div>
    {field.error && (
      <p class="err" role="alert">
        <Icon name="alert" />
        <span>{field.error}</span>
      </p>
    )}
    <p class="note">{field.note}</p>
  </div>
);

const Models = ({ sheet }: { sheet: ServiceSheetModel }) =>
  sheet.models && (
    <div class="service-field">
      <span class="f" id="service-model">
        {texts.model}
      </span>
      <div class="seg" role="radiogroup" aria-labelledby="service-model">
        {sheet.models.map((model) => (
          // biome-ignore lint/a11y/useSemanticElements: un botón por modelo, como el resto de la maqueta.
          <button
            key={model.id}
            type="button"
            role="radio"
            aria-checked={model.on}
            class={model.on ? 'on' : undefined}
            onClick={model.choose}
          >
            {model.name}
          </button>
        ))}
      </div>
      <p class="note">{sheet.modelNote}</p>
    </div>
  );

const TestResult = ({ sheet }: { sheet: ServiceSheetModel }) => {
  if (sheet.testState === 'idle') return null;
  const kind = { testing: 'run', works: 'ok', fails: 'bad' }[sheet.testState];
  const icon = { testing: 'load', works: 'check', fails: 'alert' } as const;
  return (
    <div class={`status ${kind}`} role="status">
      <Icon name={icon[sheet.testState]} class={sheet.testState === 'testing' ? 'spin' : ''} />
      <div>
        <b>
          {sheet.testState === 'testing'
            ? texts.testing
            : sheet.testState === 'works'
              ? texts.works
              : texts.fails}
        </b>
        {sheet.testText}
      </div>
    </div>
  );
};

export const ServiceSheet = ({ sheet }: { sheet: ServiceSheetModel }) => (
  <Panel title={sheet.title} close={texts.close} onClose={sheet.close}>
    <div class="service-sheet">
      <p class="q">{sheet.intro}</p>
      {sheet.fields.map((field) => (
        <Field key={field.id} field={field} />
      ))}
      {sheet.clearLabel && (
        <button type="button" class="link-btn" disabled={!sheet.canAct} onClick={sheet.clearSecret}>
          <Icon name="trash" />
          {sheet.clearLabel}
        </button>
      )}
      <Models sheet={sheet} />
      {sheet.error && (
        <p class="err" role="alert">
          <Icon name="alert" />
          <span>{sheet.error}</span>
        </p>
      )}
      <TestResult sheet={sheet} />
      <div class="stack">
        <button
          type="button"
          class="btn block"
          disabled={!sheet.canAct || sheet.testState === 'testing'}
          onClick={sheet.test}
        >
          {sheet.testState === 'testing' ? texts.testing : texts.test}
        </button>
        <button
          type="button"
          class="btn primary block"
          disabled={!sheet.canAct}
          onClick={sheet.save}
        >
          <Icon name="finger" />
          {texts.save}
        </button>
      </div>
    </div>
  </Panel>
);

// Sin huella en este dispositivo: entrar de nuevo con Google para guardar (R7.5).
export const GoogleConfirm = ({ model }: { model: ConfirmModel }) => (
  <Panel title={model.title} close={texts.cancel} onClose={model.cancel}>
    <div class="service-confirm">
      <p class="q">{model.detail}</p>
      <iframe
        class="service-google"
        ref={model.googleFrame}
        src={model.googleFramePath}
        title={texts.google}
      />
      <button type="button" class="link-btn" onClick={model.cancel}>
        {texts.cancel}
      </button>
    </div>
  </Panel>
);
