// «Ver ticket» (04 · R3.2; 03 · R6.2): las copias chicas a pantalla completa, una debajo de la otra,
// con zoom de 1 a 3 veces. Se piden recién al abrir y se sueltan al cerrar.
import { useEffect, useState } from 'preact/hooks';
import { purchasesApi } from './api.ts';
import { texts } from './texts.ts';

export type ReceiptModel = {
  state: 'closed' | 'loading' | 'failed' | 'ready';
  copies: { url: string; caption: string | null }[];
  // «100%» a «300%».
  zoom: string;
  canZoomOut: boolean;
  canZoomIn: boolean;
  open(): void;
  close(): void;
  zoomOut(): void;
  zoomIn(): void;
};

const maxZoom = 3;

async function loadCopies(id: string, count: number) {
  const positions = Array.from({ length: count }, (_, index) => index + 1);
  const results = await Promise.all(positions.map((position) => purchasesApi.copy(id, position)));
  if (results.some((result) => !result.ok)) return undefined;
  return results.map((result, index) => ({
    url: URL.createObjectURL((result as { data: Blob }).data),
    caption: count > 1 ? texts.copy(index + 1, count) : null,
  }));
}

export function useReceipt(id: string, count: number): ReceiptModel {
  const [state, setState] = useState<ReceiptModel['state']>('closed');
  const [copies, setCopies] = useState<ReceiptModel['copies']>([]);
  const [zoom, setZoom] = useState(1);
  // Las imágenes se sueltan al cerrar o al salir de la pantalla.
  useEffect(
    () => () => {
      for (const copy of copies) URL.revokeObjectURL(copy.url);
    },
    [copies],
  );
  return {
    state,
    copies,
    zoom: `${zoom * 100}%`,
    canZoomOut: zoom > 1,
    canZoomIn: zoom < maxZoom,
    async open() {
      setZoom(1);
      setState('loading');
      const loaded = await loadCopies(id, count);
      if (loaded === undefined) return setState('failed');
      setCopies(loaded);
      setState('ready');
    },
    close() {
      setCopies([]);
      setState('closed');
    },
    zoomOut: () => setZoom(zoom - 1),
    zoomIn: () => setZoom(zoom + 1),
  };
}
