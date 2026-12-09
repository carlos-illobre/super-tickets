// Las imágenes en el mismo proceso, para las pruebas y las de punta a punta: los mismos trabajos que
// en el contenedor (jobs.ts), sin la red de por medio.
import type { Images } from './images.ts';
import { copy, normalize, pdfInfo, pdfPages } from './jobs.ts';

// Lo que sharp o poppler no pudieron abrir o armar.
const orUnreadable = async <T>(work: Promise<T>): Promise<T | 'unreadable'> =>
  work.catch(() => 'unreadable' as const);

export const localImages = (): Images => ({
  normalize: (photo) => orUnreadable(normalize(photo)),
  copy: (image) => orUnreadable(copy(image)),
  pdfInfo: (pdf) => orUnreadable(pdfInfo(pdf)),
  pdfPages: (pdf) => orUnreadable(pdfPages(pdf)),
});
