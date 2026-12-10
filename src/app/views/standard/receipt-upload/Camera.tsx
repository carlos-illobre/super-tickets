// La cámara (03 · pantalla 1; maqueta 3): a pantalla completa, sin el menú. El visor con la guía y
// la parte que se saca; después de la primera foto, la foto con sus botones (R1.2); desde la segunda,
// la lista de partes (R1.6); sin permiso, cómo darlo.
import {
  type CameraModel,
  cameraTexts as texts,
  useCamera,
} from '../../../modules/receipt-upload/camera/model.ts';
import { Icon } from '../ui/Icon.tsx';
import './Camera.css';
import './CameraParts.css';

const ReadButtons = ({ camera, count }: { camera: CameraModel; count: number }) => (
  <>
    <button type="button" class="btn primary block read" onClick={camera.read}>
      {texts.read(count)}
    </button>
    <button type="button" class="tx" onClick={camera.cancel}>
      {texts.cancel}
    </button>
  </>
);

const AddPart = ({ camera }: { camera: CameraModel }) => (
  <>
    <button type="button" class="btn block" disabled={!camera.canAddPart} onClick={camera.addPart}>
      <Icon name="plus" />
      {texts.addPart}
    </button>
    {camera.canAddPart ? null : <p class="limit">{texts.partLimit}</p>}
  </>
);

const Viewfinder = ({ camera }: { camera: CameraModel }) => (
  <>
    <div class="vf">
      <video ref={camera.attach} autoplay muted playsInline />
      <div class="guide">
        <i />
      </div>
      <span class="pill top">{texts.part(camera.partNumber)}</span>
      <span class="pill bottom">{camera.photoFailed ? texts.photoFailed : texts.guide}</span>
    </div>
    <div class="ctl">
      <div class="shoot">
        <button
          type="button"
          class="tx"
          onClick={camera.parts.length ? camera.back : camera.cancel}
        >
          {camera.parts.length ? texts.back : texts.cancel}
        </button>
        <button
          type="button"
          class="shutter"
          aria-label={texts.shoot}
          disabled={camera.phase !== 'aiming' || camera.busy}
          onClick={camera.take}
        >
          <i />
        </button>
        <span />
      </div>
    </div>
  </>
);

const Taken = ({ camera }: { camera: CameraModel }) => (
  <>
    <div class="vf">
      <img src={camera.parts[0]?.url} alt={texts.part(1)} />
      <span class="pill top">{texts.part(1)}</span>
    </div>
    <div class="ctl">
      <div class="btns">
        <button type="button" class="btn" onClick={() => camera.retake()}>
          {texts.retake}
        </button>
        <button type="button" class="btn" disabled={!camera.canAddPart} onClick={camera.addPart}>
          {texts.addPart}
        </button>
      </div>
      <ReadButtons camera={camera} count={1} />
    </div>
  </>
);

const Parts = ({ camera }: { camera: CameraModel }) => (
  <>
    <div class="parts">
      <h2>{texts.partsTitle}</h2>
      <p>{texts.partsIntro}</p>
      <ol aria-label={texts.partsTitle}>
        {camera.parts.map((part) => (
          <li key={part.url} class="part">
            <img src={part.url} alt="" />
            <b>{texts.part(part.number)}</b>
            <button
              type="button"
              class="btn"
              aria-label={texts.repeatPart(part.number)}
              onClick={() => camera.retake(part.number - 1)}
            >
              {texts.repeat}
            </button>
            <button
              type="button"
              class="btn"
              aria-label={texts.removePart(part.number)}
              onClick={() => camera.removePart(part.number - 1)}
            >
              {texts.remove}
            </button>
          </li>
        ))}
      </ol>
      <AddPart camera={camera} />
    </div>
    <div class="ctl">
      <ReadButtons camera={camera} count={camera.parts.length} />
    </div>
  </>
);

const Denied = ({ camera }: { camera: CameraModel }) => (
  <>
    <div class="vf denied">
      <div>
        <Icon name="camera" />
        <p class="title">{texts.denied}</p>
        <p>
          {camera.permissionHelp} {texts.deniedAfter}
        </p>
      </div>
    </div>
    <div class="ctl">
      <button type="button" class="btn block" onClick={camera.cancel}>
        {texts.back}
      </button>
    </div>
  </>
);

const phases = {
  opening: Viewfinder,
  aiming: Viewfinder,
  taken: Taken,
  parts: Parts,
  denied: Denied,
};

export function Camera() {
  const camera = useCamera();
  const Phase = phases[camera.phase];
  return (
    <main class="cam" aria-label={texts.camera}>
      <Phase camera={camera} />
    </main>
  );
}
