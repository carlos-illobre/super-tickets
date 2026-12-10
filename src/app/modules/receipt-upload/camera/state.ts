// La cámara, paso a paso (diseño de receipt-upload, «1 · La cámara»; 03 · R1.2, R1.3, R1.6): qué se
// ve y qué parte se está sacando. Sin nada del navegador: cada cambio es una cuenta sobre el estado.
// Con una sola foto se ve esa foto (R1.2); desde la segunda, la lista de partes (R1.6).
import type { Photo } from '@carlos-illobre/camera';

// `opening`: prendiendo la cámara; `aiming`: el visor; `taken`: la primera foto; `parts`: la lista;
// `denied`: sin permiso para la cámara.
export type CameraPhase = 'opening' | 'aiming' | 'taken' | 'parts' | 'denied';

// Una parte sacada: la foto lista para mandar y su miniatura en la memoria del celular.
export type Part = { photo: Photo; url: string };

export type CameraState = {
  phase: CameraPhase;
  parts: readonly Part[];
  // La parte que se está sacando: la siguiente, o una que se repite.
  target: number;
};

// Hasta 20 fotos por ticket (03 · R1.3).
export const maxParts = 20;

export const initialCamera: CameraState = { phase: 'opening', parts: [], target: 0 };

// Lo que se ve con las partes que hay: una sola foto, o la lista.
const showing = (parts: readonly Part[], target: number): CameraState => ({
  phase: parts.length === 1 ? 'taken' : 'parts',
  parts,
  target,
});

export function took(state: CameraState, part: Part): CameraState {
  const parts = [...state.parts];
  parts[state.target] = part;
  return showing(parts, state.target);
}

// «Volver a sacar» (con una foto) o «Repetir» (en la lista): la cámara, lista para esa parte; la
// foto vieja queda hasta que se saque la nueva, salvo con una sola, que se descarta (03 · E03).
export function retake(state: CameraState, position: number): CameraState {
  const parts = state.phase === 'taken' ? [] : state.parts;
  return { phase: 'opening', parts, target: position };
}

// Con 20, el botón está apagado (R1.3).
export const addPart = (state: CameraState): CameraState => ({
  phase: 'opening',
  parts: state.parts,
  target: state.parts.length,
});

// «Borrar», en la lista: las siguientes se renumeran; si queda una sola, se sigue como con una sola
// foto (R1.6).
export function removePart(state: CameraState, position: number): CameraState {
  const parts = state.parts.filter((_, index) => index !== position);
  return showing(parts, parts.length - 1);
}

// «Volver» desde el visor, con partes ya sacadas.
export const backToParts = (state: CameraState): CameraState =>
  showing(state.parts, state.parts.length - 1);

export const isAiming = (phase: CameraPhase) => phase === 'opening' || phase === 'aiming';
