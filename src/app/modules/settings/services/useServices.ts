// Los servicios en Configuración (08 · pantallas 1 y 3; R7): cada uno con sus renglones ya escritos
// (de dónde sale cada dato, las claves solo por cómo terminan, lo que falta del mail) y su hoja, que
// se abre si el servidor puede guardar y hay conexión (R7.10, R7.11).
import type { ServicesView } from '@super-tickets/shared/contracts/services';
import type { ConfirmModel } from './confirm.ts';
import { aiLines, mailLines, modelName, type ServiceLine, secretNote } from './rules.ts';
import { type FieldId, fieldsOf, initialValues, type ServiceKind } from './sheet.ts';
import { texts } from './texts.ts';
import { type SheetState, type TestState, useServiceSheet } from './useServiceSheet.ts';

export type ServiceRow = { kind: ServiceKind; title: string; lines: ServiceLine[] };

export type ServiceField = {
  id: FieldId;
  label: string;
  value: string;
  secret: boolean;
  note: string;
  error: string | null;
  set(value: string): void;
};

export type ModelChoice = { id: string; name: string; on: boolean; choose(): void };

export type ServiceSheetModel = {
  title: string;
  intro: string;
  fields: ServiceField[];
  // Solo en la IA: los modelos con precio, uno elegido, y de dónde sale.
  models: ModelChoice[] | null;
  modelNote: string;
  // «Borrar la clave guardada», si hay una guardada en la aplicación (E19).
  clearLabel: string | null;
  clearSecret(): void;
  testState: TestState;
  testText: string | null;
  error: string | null;
  canAct: boolean;
  test(): void;
  save(): void;
  close(): void;
};

export type ServicesModel = {
  rows: ServiceRow[];
  hint: string;
  canOpen: boolean;
  open(kind: ServiceKind): void;
  sheet: ServiceSheetModel | null;
  confirm: ConfirmModel | null;
};

type Sheet = ReturnType<typeof useServiceSheet>;

const titles = { ai: texts.ai, mail: texts.mail };

function fieldOf(view: ServicesView, state: SheetState, sheet: Sheet, id: FieldId): ServiceField {
  const secret = id === 'apiKey' || id === 'password';
  const shown = state.kind === 'ai' ? view.ai.apiKey : view.mail[id as keyof ServicesView['mail']];
  return {
    id,
    label: texts[id],
    value: state.values[id] as string,
    secret,
    note: secret
      ? secretNote(shown as ServicesView['ai']['apiKey'])
      : texts.sources[(shown as { source: keyof typeof texts.sources }).source],
    error: state.errors[id] ?? null,
    set: (value) => sheet.set(id, value),
  };
}

function sheetOf(view: ServicesView, sheet: Sheet, online: boolean): ServiceSheetModel | null {
  const { state } = sheet;
  if (state === null) return null;
  const secret = state.kind === 'ai' ? view.ai.apiKey : view.mail.password;
  return {
    title: titles[state.kind],
    intro: state.kind === 'ai' ? texts.aiIntro : texts.mailIntro,
    fields: fieldsOf[state.kind].map((id) => fieldOf(view, state, sheet, id)),
    models:
      state.kind === 'ai'
        ? view.models.map((id) => ({
            id,
            name: modelName(id),
            on: state.values.model === id,
            choose: () => sheet.set('model', id),
          }))
        : null,
    modelNote: `${texts.sources[view.ai.model.source]}. ${texts.modelNote}`,
    clearLabel:
      secret.source === 'app' ? (state.kind === 'ai' ? texts.clearKey : texts.clearPassword) : null,
    clearSecret: () => sheet.save(true),
    testState: state.test.state,
    testText: state.test.detail,
    error: state.error,
    canAct: online && !state.saving,
    test: sheet.test,
    save: () => sheet.save(),
    close: sheet.close,
  };
}

export function useServices(
  view: ServicesView | undefined,
  reload: () => Promise<void>,
  online: boolean,
): ServicesModel {
  const sheet = useServiceSheet(reload);
  const canOpen = view?.canSave === true && online;
  return {
    rows: view
      ? [
          { kind: 'ai', title: texts.ai, lines: aiLines(view.ai) },
          { kind: 'mail', title: texts.mail, lines: mailLines(view.mail) },
        ]
      : [],
    hint: view?.canSave === false ? texts.noMasterKey : texts.hint,
    canOpen,
    // Solo se ofrece si `canOpen`.
    open: (kind) => sheet.open(kind, initialValues(kind, view as ServicesView)),
    sheet: view ? sheetOf(view, sheet, online) : null,
    confirm: sheet.confirm,
  };
}
