// Las reglas de cómo se ven los servicios (08 · R7.2, R7.3, R7.7), sin tecnología: el nombre de cada
// modelo, cómo se dice una clave y de dónde sale, y los renglones de cada servicio en Configuración.
import type { ServiceSource, ServicesView } from '@super-tickets/shared/contracts/services';
import { texts } from './texts.ts';

// «claude-haiku-5-5» → «Haiku 5.5».
export function modelName(id: string): string {
  const [family, ...version] = id.replace(/^claude-/, '').split('-') as [string, ...string[]];
  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${version.join('.')}`.trim();
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

// «configurada, termina en …Xk9Q · del servidor», o «sin configurar».
const secretLine = (secret: { last4: string | null; source: ServiceSource }) =>
  secret.source === 'none'
    ? lower(texts.sources.none)
    : `${lower(texts.secret(secret.last4))} · ${lower(texts.sources[secret.source])}`;

const valueLine = (value: string | null, source: ServiceSource) =>
  value === null ? lower(texts.sources.none) : `${value} · ${lower(texts.sources[source])}`;

export type ServiceLine = { text: string; warn: boolean };

export function aiLines(ai: ServicesView['ai']): ServiceLine[] {
  const model = ai.model.value === null ? null : `Claude ${modelName(ai.model.value)}`;
  return [
    { text: `${texts.keyRow}: ${secretLine(ai.apiKey)}`, warn: false },
    { text: `${texts.modelRow}: ${valueLine(model, ai.model.source)}`, warn: false },
  ];
}

// Si falta algo, qué (R7.7); si no, la casilla y su contraseña.
export function mailLines(mail: ServicesView['mail']): ServiceLine[] {
  if (mail.missing.length > 0)
    return [
      { text: texts.missing(mail.missing.map((name) => texts.missingNames[name])), warn: true },
    ];
  return [
    { text: valueLine(mail.user.value, mail.user.source), warn: false },
    { text: `${texts.passwordRow}: ${secretLine(mail.password)}`, warn: false },
  ];
}

// La nota debajo de una clave en la hoja.
export const secretNote = (secret: { last4: string | null; source: ServiceSource }) =>
  secret.source === 'none'
    ? texts.sources.none
    : `${texts.secret(secret.last4)} · ${texts.sources[secret.source]}. ${texts.keepSecret}`;
