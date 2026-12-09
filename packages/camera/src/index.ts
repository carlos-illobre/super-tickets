// La cámara de una aplicación web (ver el README): el visor, el QR de la foto entera y el achique.
export {
  type Camera,
  type CameraDevice,
  type CameraOptions,
  createCamera,
  type Photo,
  type Viewfinder,
} from './camera.ts';
export { findQr } from './detectors.ts';
export { permissionHelp } from './permission.ts';
export { type Opened, type Opener, shrinkPhoto, targetSize } from './shrink.ts';
