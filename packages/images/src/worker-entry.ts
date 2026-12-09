// La entrada del contenedor `images` (ADR-006, fuera de la cobertura; deploy/compose.yml): deja
// abiertos solo los lectores de JPEG, PNG y WebP de sharp, de a una imagen y sin caché, lee sus
// topes del entorno, sin valores por omisión, y atiende en su puerto. Lo que decide (formatos, topes,
// calidad) está en jobs.ts y service.ts, con pruebas.
import sharp from 'sharp';
import { lockLoaders } from './jobs.ts';
import { localImages } from './local.ts';
import { createImagesService } from './service.ts';

const number = (name: string) => {
  const value = Number(process.env[name]);
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`Falta o está mal ${name}`);
  return value;
};

sharp.concurrency(1);
sharp.cache(false);
lockLoaders();
const service = createImagesService(localImages(), {
  maxBytes: number('IMAGES_MAX_BYTES'),
  waiting: number('IMAGES_WAITING'),
});
service.listen(number('IMAGES_PORT'));
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => service.close());
