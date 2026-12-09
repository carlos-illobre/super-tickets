// Los tickets que salieron de la cámara y todavía no se mandaron (03 · R2.1): sus fotos viven solo
// en la memoria del celular, nunca se guardan en él (constitución, V).

import { createStore } from '@carlos-illobre/app-kit/store';
import type { Photo } from '@carlos-illobre/camera';

export type Outgoing = { photos: readonly Photo[] };

export const outbox = createStore<readonly Outgoing[]>([]);

export function enqueue(photos: readonly Photo[]): void {
  outbox.set([...outbox.get(), { photos }]);
}
