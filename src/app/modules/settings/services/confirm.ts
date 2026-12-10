// Confirmar que es Carlos antes de guardar un servicio (08 · R7.5; 01 · R3.5): la huella, si este
// dispositivo la tiene; si no, el botón de Google de Entrar, en una hoja encima. Cancelada o
// fallida, no se guarda y la hoja lo dice.
import type { ConfirmationProof } from '@super-tickets/shared/contracts/sign-in';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { confirmWithPasskey, createGoogleEntry, googleFramePath } from '../../sign-in/index.ts';
import type { ServiceKind } from './sheet.ts';
import { texts } from './texts.ts';

export type ConfirmModel = {
  title: string;
  detail: string;
  googleFramePath: string;
  googleFrame(frame: HTMLIFrameElement | null): void;
  cancel(): void;
};

type Events = {
  confirmed(proof: ConfirmationProof, clear: boolean): void;
  refused(error: string): void;
};

type Pending = { kind: ServiceKind; clear: boolean };

export function useConfirm(events: Events) {
  const [pending, setPending] = useState<Pending | null>(null);
  const waiting = useRef<Pending | null>(null);
  waiting.current = pending;
  const google = useMemo(
    () =>
      createGoogleEntry({
        credential(credential) {
          const { clear } = waiting.current as Pending;
          setPending(null);
          events.confirmed({ google: credential }, clear);
        },
        failed() {
          setPending(null);
          events.refused(texts.saveFailed);
        },
      }),
    [],
  );
  useEffect(() => google.stop, []);

  async function ask(kind: ServiceKind, clear: boolean) {
    const result = await confirmWithPasskey();
    if ('proof' in result) return events.confirmed(result.proof, clear);
    if (result.problem === 'no-passkey') return setPending({ kind, clear });
    events.refused(result.problem === 'offline' ? texts.saveFailed : texts.notConfirmed);
  }

  const model: ConfirmModel | null = pending && {
    title: texts.confirmTitle,
    detail: texts.confirmGoogle(pending.kind === 'ai' ? texts.whatAi : texts.whatMail),
    googleFramePath,
    googleFrame: google.attach,
    cancel() {
      setPending(null);
      events.refused(texts.notConfirmed);
    },
  };
  return { ask: (kind: ServiceKind, clear: boolean) => void ask(kind, clear), model };
}
