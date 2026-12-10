// El modelo de la cámara (diseño de receipt-upload, «1 · La cámara»): prende el visor solo mientras
// se apunta, saca la foto, busca el QR y la achica (platform/camera), y lleva las partes en orden
// con state.ts. «Leer ticket» vuelve a Inicio enseguida y deja las fotos para mandar (03 · R2.1).

import type { Viewfinder } from '@carlos-illobre/camera';
import { permissionHelp } from '@carlos-illobre/camera';
import { type Dispatch, type StateUpdater, useEffect, useRef, useState } from 'preact/hooks';
import { camera } from '../../../platform/camera.ts';
import { paths, router } from '../../../platform/router.ts';
import { enqueue, takeReplacing } from '../outbox.ts';
import {
  addPart,
  backToParts,
  type CameraPhase,
  type CameraState,
  initialCamera,
  isAiming,
  maxParts,
  type Part,
  removePart,
  retake,
  took,
} from './state.ts';
import { cameraTexts as texts } from './texts.ts';

export type CameraModel = {
  phase: CameraPhase;
  // La parte que se está sacando, desde 1.
  partNumber: number;
  parts: { number: number; url: string }[];
  busy: boolean;
  photoFailed: boolean;
  canAddPart: boolean;
  // Cómo dar permiso a la cámara en este celular.
  permissionHelp: string;
  attach(video: HTMLVideoElement | null): void;
  take(): void;
  retake(position?: number): void;
  addPart(): void;
  removePart(position: number): void;
  back(): void;
  read(): void;
  cancel(): void;
};

const installed = () => matchMedia('(display-mode: standalone)').matches;
const urlOf = (bytes: Uint8Array) =>
  URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/jpeg' }));
const release = (parts: readonly Part[], kept: readonly Part[] = []) => {
  for (const part of parts) if (!kept.includes(part)) URL.revokeObjectURL(part.url);
};
const leave = () => router.navigate(paths.home, { replace: true });

// El visor prendido mientras se apunta, en el video de la vista.
function useViewfinder(state: CameraState, setState: Dispatch<StateUpdater<CameraState>>) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const viewfinder = useRef<Viewfinder | undefined>(undefined);
  const aiming = isAiming(state.phase);
  useEffect(() => {
    if (!(aiming && video)) return;
    let stopped = false;
    void camera.start(video).then((started) => {
      if (started === 'denied') return setState((now) => ({ ...now, phase: 'denied' }));
      if (stopped) return started.stop();
      viewfinder.current = started;
      setState((now) => ({ ...now, phase: 'aiming' }));
    });
    return () => {
      stopped = true;
      viewfinder.current?.stop();
      viewfinder.current = undefined;
    };
  }, [aiming, video]);
  return { attach: setVideo, viewfinder };
}

// Sacar la foto: el visor la saca entera, la cámara busca el QR y la achica.
function useShutter(
  viewfinder: { current: Viewfinder | undefined },
  onPhoto: (part: Part) => void,
) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function take() {
    // El disparador se prende solo con el visor prendido y sin otra foto en camino.
    setBusy(true);
    setFailed(false);
    const photo = await (viewfinder.current as Viewfinder)
      .take()
      .then((whole) => camera.prepare(whole))
      .catch(() => undefined);
    setBusy(false);
    if (photo) onPhoto({ photo, url: urlOf(photo.bytes) });
    else setFailed(true);
  }
  return { busy, failed, take: () => void take(), clear: () => setFailed(false) };
}

export function useCamera(): CameraModel {
  const [state, setState] = useState<CameraState>(initialCamera);
  // El ticket que no se pudo leer y cuyas fotos se reemplazan («Sacar otra»), si se abrió por eso.
  const [replaces] = useState(takeReplacing);
  const { attach, viewfinder } = useViewfinder(state, setState);
  const change = (next: CameraState) => {
    release(state.parts, next.parts);
    shutter.clear();
    setState(next);
  };
  const shutter = useShutter(viewfinder, (part) => change(took(state, part)));

  return {
    phase: state.phase,
    partNumber: state.target + 1,
    parts: state.parts.map((part, index) => ({ number: index + 1, url: part.url })),
    busy: shutter.busy,
    photoFailed: shutter.failed,
    canAddPart: state.parts.length < maxParts,
    permissionHelp: permissionHelp(navigator.userAgent, installed(), texts.appName),
    attach,
    take: shutter.take,
    retake: (position = state.target) => change(retake(state, position)),
    addPart: () => change(addPart(state)),
    removePart: (position) => change(removePart(state, position)),
    back: () => change(backToParts(state)),
    read() {
      enqueue(
        state.parts.map((part) => part.photo),
        replaces,
      );
      release(state.parts);
      leave();
    },
    cancel() {
      release(state.parts);
      leave();
    },
  };
}
