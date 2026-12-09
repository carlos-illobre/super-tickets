// La cámara de una aplicación web, sin nada de ninguna aplicación: prender el visor, sacar la foto
// en su tamaño completo, buscar el QR en la foto entera y achicarla. Lo que habla con el navegador
// (getUserMedia, ImageCapture, el canvas) está en device.ts, que se cambia en las pruebas.
import { findQr } from './detectors.ts';
import { type Opener, shrinkPhoto } from './shrink.ts';

// El visor prendido: sacar una foto entera y apagarlo.
export type Viewfinder = { take(): Promise<Blob>; stop(): void };

export type CameraDevice = {
  // Prende la cámara de atrás en el video; falla si no hay cámara o no dan permiso.
  start(video: HTMLVideoElement): Promise<Viewfinder>;
  open: Opener;
};

export type CameraOptions = {
  device: CameraDevice;
  // El lado más largo y la calidad del JPEG que se manda.
  maxSide: number;
  quality: number;
  // Lo más largo que se toma del texto de un QR.
  qrMaxLength: number;
};

// Una foto lista para mandar: achicada, sin los datos del celular, y el texto del QR si tenía.
export type Photo = { bytes: Uint8Array; qrText: string | undefined };

export function createCamera({ device, maxSide, quality, qrMaxLength }: CameraOptions) {
  return {
    // El visor, o `denied` si no hay cámara o no dan permiso.
    async start(video: HTMLVideoElement): Promise<Viewfinder | 'denied'> {
      return device.start(video).catch(() => 'denied' as const);
    },
    // El QR se busca antes de achicar; una foto que no se puede abrir no sirve.
    async prepare(photo: Blob): Promise<Photo | undefined> {
      const qrText = await findQr(photo, qrMaxLength);
      const bytes = await shrinkPhoto(photo, { maxSide, quality }, device.open);
      return bytes && { bytes, qrText };
    },
  };
}

export type Camera = ReturnType<typeof createCamera>;
