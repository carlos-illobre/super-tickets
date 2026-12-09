// Ver imágenes a pantalla completa (04 · R3.2; 03 · R4.2): una debajo de la otra, con zoom de 1 a 3
// veces. Se piden recién al abrir y se sueltan al cerrar o al salir de la pantalla. Quien lo usa dice
// cómo traerlas y cómo se rotula cada una. Lo que llega como texto (la copia de un ticket que vino en
// el texto de un mail, 03 · R6.2) se muestra como texto.
import type { ApiResult } from '@carlos-illobre/app-kit/api';
import { useEffect, useState } from 'preact/hooks';

export type ViewerModel = {
  state: 'closed' | 'loading' | 'failed' | 'ready';
  // Una imagen trae `url`; un texto, `text`.
  images: { url: string | null; text: string | null; caption: string | null }[];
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

export type ViewerSource = {
  // Las imágenes, o nada si alguna no llegó.
  load(): Promise<Blob[] | undefined>;
  caption(number: number, count: number): string | null;
};

export function useViewer(source: ViewerSource): ViewerModel {
  const [state, setState] = useState<ViewerModel['state']>('closed');
  const [images, setImages] = useState<ViewerModel['images']>([]);
  const [zoom, setZoom] = useState(1);
  useEffect(
    () => () => {
      for (const image of images) if (image.url !== null) URL.revokeObjectURL(image.url);
    },
    [images],
  );
  return {
    state,
    images,
    zoom: `${zoom * 100}%`,
    canZoomOut: zoom > 1,
    canZoomIn: zoom < maxZoom,
    async open() {
      setZoom(1);
      setState('loading');
      const blobs = await source.load();
      if (blobs === undefined) return setState('failed');
      const shown = await Promise.all(blobs.map(shownOf));
      setImages(
        shown.map((one, index) => ({ ...one, caption: source.caption(index + 1, blobs.length) })),
      );
      setState('ready');
    },
    close() {
      setImages([]);
      setState('closed');
    },
    zoomOut: () => setZoom(zoom - 1),
    zoomIn: () => setZoom(zoom + 1),
  };
}

const shownOf = async (blob: Blob) =>
  blob.type.startsWith('text/')
    ? { url: null, text: await blob.text() }
    : { url: URL.createObjectURL(blob), text: null };

// Todas las imágenes de 1 a `count`, o nada si alguna no llegó.
export async function loadAll(
  count: number,
  one: (position: number) => Promise<ApiResult<Blob>>,
): Promise<Blob[] | undefined> {
  const positions = Array.from({ length: count }, (_, index) => index + 1);
  const results = await Promise.all(positions.map(one));
  if (results.some((result) => !result.ok)) return undefined;
  return results.map((result) => (result as { data: Blob }).data);
}
