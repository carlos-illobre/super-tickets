// Lo único que habla con la cámara y el canvas del navegador (ADR-006, fuera de la cobertura):
// prende la cámara de atrás con la mayor resolución que dé, saca la foto en su tamaño completo con
// ImageCapture.takePhoto() donde existe (si no, dibuja el cuadro del video en un canvas) y abre y
// dibuja una foto en JPEG, derecha según su orientación. Lo que decide está en los otros archivos.
import type { CameraDevice, Viewfinder } from './camera.ts';
import type { Opened, Opener } from './shrink.ts';

type Capture = { takePhoto(): Promise<Blob> };
type CaptureClass = new (track: MediaStreamTrack) => Capture;

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));

// El cuadro del video, entero, cuando no hay ImageCapture o no anda con esta cámara.
async function frameOf(video: HTMLVideoElement): Promise<Blob> {
  const canvas = canvasOf(video.videoWidth, video.videoHeight);
  canvas.getContext('2d')?.drawImage(video, 0, 0);
  const jpeg = await toJpeg(canvas, 0.95);
  if (!jpeg) throw new Error('No se pudo sacar la foto');
  return jpeg;
}

async function start(video: HTMLVideoElement): Promise<Viewfinder> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 4096 },
      height: { ideal: 4096 },
    },
  });
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  const [track] = stream.getVideoTracks();
  const ImageCapture = (globalThis as { ImageCapture?: CaptureClass }).ImageCapture;
  return {
    async take() {
      const photo =
        ImageCapture && track
          ? await new ImageCapture(track).takePhoto().catch(() => undefined)
          : undefined;
      return photo ?? frameOf(video);
    },
    stop() {
      for (const each of stream.getTracks()) each.stop();
      video.srcObject = null;
    },
  };
}

const open: Opener = async (photo) => {
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' }).catch(
    () => undefined,
  );
  if (!bitmap) return undefined;
  const opened: Opened = {
    width: bitmap.width,
    height: bitmap.height,
    async encode(width, height, quality) {
      const canvas = canvasOf(width, height);
      const context = canvas.getContext('2d');
      if (!context) return null;
      context.drawImage(bitmap, 0, 0, width, height);
      return toJpeg(canvas, quality);
    },
    close: () => bitmap.close(),
  };
  return opened;
};

export const browserCamera: CameraDevice = { start, open };
