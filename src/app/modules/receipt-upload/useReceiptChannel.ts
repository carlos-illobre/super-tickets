// El canal en tiempo real de los tickets (ADR-017), pedido por el marco y no por Inicio: mientras
// algún ticket se manda o se lee, cada cambio y el aviso de lo que se guardó llegan en cualquier
// pantalla (03 · R2.3, E09).
import { useStore } from '@carlos-illobre/app-kit/store';
import { receiptUploadTopic } from '@super-tickets/shared/contracts/receipt-upload';
import { useEffect } from 'preact/hooks';
import { realtime } from '../../platform/realtime.ts';
import { outbox } from './outbox.ts';
import { applyChange, awaiting, pending } from './pending.ts';

export function useReceiptChannel(): void {
  const waiting = awaiting(useStore(pending), useStore(outbox).length);
  useEffect(
    () => (waiting ? realtime.want(receiptUploadTopic, applyChange) : undefined),
    [waiting],
  );
}
