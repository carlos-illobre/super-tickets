// La cámara de la aplicación (packages/camera; ADR-011): la foto achicada a 2.576 px de lado, el
// máximo que la IA usa sin achicar por su cuenta, en JPEG con calidad 0,85, y el texto del QR hasta
// el tope que acepta el servidor. Las pruebas cambian lo que habla con el navegador.
import { createCamera } from '@carlos-illobre/camera';
import { browserCamera } from '@carlos-illobre/camera/device';
import { maxQrTextLength } from '@super-tickets/shared/fiscal-qr';

export const camera = createCamera({
  device: browserCamera,
  maxSide: 2576,
  quality: 0.85,
  qrMaxLength: maxQrTextLength,
});
