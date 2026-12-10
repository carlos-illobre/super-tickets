// La fachada de la cámara para la vista (ADR-005): su modelo y sus textos. Aparte de model.ts, así
// la cámara se baja recién al abrirla y no viaja con el arranque.
export { cameraTexts } from './texts.ts';
export { type CameraModel, useCamera } from './useCamera.ts';
