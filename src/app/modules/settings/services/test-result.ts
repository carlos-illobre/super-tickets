// Lo que dice «Probar» con la respuesta del servidor (08 · R7.4): «Anda» con qué se probó, o «No
// anda» con qué hacer. Sin respuesta, no se pudo llegar.
import type { AiTestResult, MailTestResult } from '@super-tickets/shared/contracts/services';
import type { ServiceKind } from './sheet.ts';
import { texts } from './texts.ts';

type Answer = { ok: true; data: AiTestResult | MailTestResult } | { ok: false; error: string };

export function testResult(kind: ServiceKind, answer: Answer) {
  const works = {
    state: 'works' as const,
    detail: kind === 'ai' ? texts.aiWorks : texts.mailWorks,
  };
  if (answer.ok && answer.data.ok) return works;
  const problem = answer.ok && !answer.data.ok ? answer.data.problem : 'unreachable';
  const key = problem === 'unreachable' ? (`${kind}-unreachable` as const) : problem;
  return { state: 'fails' as const, detail: texts.problems[key] };
}
