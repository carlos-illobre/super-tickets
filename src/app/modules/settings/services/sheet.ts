// Lo que la hoja de un servicio arma con los datos (08 · pantalla 3; R7.2, R7.9): los valores al
// abrirla (las claves, vacías), la validación con el contrato y lo que se manda al probar y al
// guardar. Sin estado: lo usa useServiceSheet.
import {
  mailAddress,
  mailHost,
  mailUser,
  maxSecretLength,
  type ServicesView,
} from '@super-tickets/shared/contracts/services';
import type { AiData, MailData } from './api.ts';
import { texts } from './texts.ts';

export type ServiceKind = 'ai' | 'mail';
export type FieldId = 'apiKey' | 'host' | 'user' | 'password' | 'receiptsAddress' | 'ownerAddress';
export type Values = Partial<Record<FieldId | 'model', string>>;
export type Errors = Partial<Record<FieldId, string>>;

export const fieldsOf: Record<ServiceKind, FieldId[]> = {
  ai: ['apiKey'],
  mail: ['host', 'user', 'password', 'receiptsAddress', 'ownerAddress'],
};

export function initialValues(kind: ServiceKind, view: ServicesView): Values {
  if (kind === 'ai')
    return { apiKey: '', model: view.ai.model.value ?? (view.models[0] as string) };
  const { mail } = view;
  return {
    host: mail.host.value ?? '',
    user: mail.user.value ?? '',
    password: '',
    receiptsAddress: mail.receiptsAddress.value ?? '',
    ownerAddress: mail.ownerAddress.value ?? '',
  };
}

// Cómo se escribe cada dato que no es una clave, y qué se dice si no.
const formats = {
  host: { schema: mailHost, bad: texts.badHost },
  user: { schema: mailUser, bad: texts.needed },
  receiptsAddress: { schema: mailAddress, bad: texts.badAddress },
  ownerAddress: { schema: mailAddress, bad: texts.badAddress },
};

// Una clave: vacía, queda la que está; si no, hasta el tope.
const checkSecret = (value: string) =>
  value.length > maxSecretLength ? { error: texts.tooLong } : { value };

function checkFormat(field: keyof typeof formats, value: string) {
  const parsed = formats[field].schema.safeParse(value);
  if (parsed.success) return { value: parsed.data };
  return { error: value === '' ? texts.needed : formats[field].bad };
}

// Cada dato escrito, ya limpio, o su error (R7.9).
export function validate(fields: FieldId[], values: Values) {
  const errors: Errors = {};
  const clean: Values = {};
  for (const field of fields) {
    const value = (values[field] as string).trim();
    const checked =
      field === 'apiKey' || field === 'password' ? checkSecret(value) : checkFormat(field, value);
    if ('error' in checked) errors[field] = checked.error;
    else clean[field] = checked.value;
  }
  return { errors, clean };
}

// Lo que se prueba: los datos de la conexión, sin los que se guardan aparte.
export const testFields: Record<ServiceKind, FieldId[]> = {
  ai: ['apiKey'],
  mail: ['host', 'user', 'password'],
};

// Una clave escrita va; vacía, queda la que está; `null`, se borra.
const secretPart = <K extends string>(name: K, value: string | undefined, clear: boolean) =>
  (clear ? { [name]: null } : value ? { [name]: value } : {}) as Partial<Record<K, string | null>>;

export const aiBody = (values: Values, clear = false): AiData => ({
  model: values.model as string,
  ...secretPart('apiKey', values.apiKey, clear),
});

export const mailBody = (values: Values, clear = false): MailData => ({
  host: values.host as string,
  user: values.user as string,
  receiptsAddress: values.receiptsAddress as string,
  ownerAddress: values.ownerAddress as string,
  ...secretPart('password', values.password, clear),
});

// Probar (R7.4): sin la clave escrita, la que vale.
export const aiTestBody = (values: Values) => ({
  model: values.model as string,
  ...(values.apiKey ? { apiKey: values.apiKey } : {}),
});

export const mailTestBody = (values: Values) => ({
  host: values.host as string,
  user: values.user as string,
  ...(values.password ? { password: values.password } : {}),
});
