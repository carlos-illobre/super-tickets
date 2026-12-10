// La hoja de un servicio (08 · pantalla 3; R7.4–R7.6, R7.9): los datos, «Probar» con los que se
// están por guardar (`idle` → `testing` → `works` | `fails`; un cambio vuelve a `idle`) y «Guardar»,
// que valida, pide confirmar que es Carlos (confirm.ts) y manda todo el servicio junto. Guardado,
// cierra, lo avisa sin «Deshacer» y vuelve a traer Configuración.
import type { ConfirmationProof } from '@super-tickets/shared/contracts/sign-in';
import { useRef, useState } from 'preact/hooks';
import { notices } from '../../../platform/notices.ts';
import { servicesApi } from './api.ts';
import { type ConfirmModel, useConfirm } from './confirm.ts';
import {
  aiBody,
  aiTestBody,
  type Errors,
  type FieldId,
  fieldsOf,
  mailBody,
  mailTestBody,
  type ServiceKind,
  testFields,
  type Values,
  validate,
} from './sheet.ts';
import { testResult } from './test-result.ts';
import { texts } from './texts.ts';

export type TestState = 'idle' | 'testing' | 'works' | 'fails';

export type SheetState = {
  kind: ServiceKind;
  values: Values;
  errors: Errors;
  test: { state: TestState; detail: string | null };
  error: string | null;
  saving: boolean;
};

type Update = (patch: Partial<SheetState>) => void;

const idle = { state: 'idle' as const, detail: null };

const saveError = (error: string) =>
  error === 'confirmation-failed'
    ? texts.notConfirmed
    : error === 'no-master-key'
      ? texts.noMasterKey
      : texts.saveFailed;

// Manda el servicio con la prueba; guardado, cierra, avisa y vuelve a traer Configuración.
async function send(sheet: SheetState, proof: ConfirmationProof, clear: boolean, done: Done) {
  const result =
    sheet.kind === 'ai'
      ? await servicesApi.saveAi({ ...aiBody(sheet.values, clear), proof })
      : await servicesApi.saveMail({ ...mailBody(sheet.values, clear), proof });
  if (result.ok) {
    done.close();
    notices.notify(sheet.kind === 'ai' ? texts.savedAi : texts.savedMail);
    await done.reload();
  } else done.update({ saving: false, error: saveError(result.error) });
}

type Done = { update: Update; close(): void; reload(): Promise<void> };

// Prueba los datos de la conexión; la contraseña que hace falta escribir va al lado del campo.
async function test(sheet: SheetState, update: Update) {
  const { errors, clean } = validate(testFields[sheet.kind], sheet.values);
  if (Object.keys(errors).length > 0) return update({ errors });
  update({ errors: {}, error: null, test: { state: 'testing', detail: null } });
  const values = { ...sheet.values, ...clean };
  const result =
    sheet.kind === 'ai'
      ? await servicesApi.testAi(aiTestBody(values))
      : await servicesApi.testMail(mailTestBody(values));
  if (!result.ok && result.error === 'password-required')
    return update({ test: idle, errors: { password: texts.passwordRequired } });
  update({ test: testResult(sheet.kind, result) });
}

export function useServiceSheet(reload: () => Promise<void>) {
  const [state, setState] = useState<SheetState | null>(null);
  const current = useRef<SheetState | null>(null);
  current.current = state;
  const now = () => current.current as SheetState;
  const update: Update = (patch) => setState((was) => (was === null ? null : { ...was, ...patch }));
  const done: Done = { update, close: () => setState(null), reload };
  const confirm = useConfirm({
    confirmed: (proof, clear) => void send(now(), proof, clear, done),
    refused: (error) => update({ saving: false, error }),
  });
  // Valida y pide la confirmación; `clear` borra la clave guardada.
  function save(clear = false) {
    const { errors, clean } = validate(fieldsOf[now().kind], now().values);
    if (Object.keys(errors).length > 0) return update({ errors });
    update({ values: { ...now().values, ...clean }, errors: {}, error: null, saving: true });
    confirm.ask(now().kind, clear);
  }
  return {
    state,
    confirm: confirm.model as ConfirmModel | null,
    open: (kind: ServiceKind, values: Values) =>
      setState({ kind, values, errors: {}, test: idle, error: null, saving: false }),
    set: (field: FieldId | 'model', value: string) =>
      setState(
        (was) =>
          was && { ...was, values: { ...was.values, [field]: value }, errors: {}, test: idle },
      ),
    test: () => void test(now(), update),
    save,
    close: done.close,
  };
}
