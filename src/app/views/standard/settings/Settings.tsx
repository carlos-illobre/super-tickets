// Configuración (08 · pantalla 1; maqueta 3): por ahora, los celulares con la huella, con «Quitar» en
// cada uno y «Usar la huella en este celular» si corresponde. Lo demás de Configuración llega con
// sus entregas.
import { texts as appTexts, type ShellModel } from '../../../modules/app/model.ts';
import {
  type DeviceRow,
  type TrustedDevicesModel,
  texts,
  useTrustedDevices,
} from '../../../modules/settings/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../ui/Button.css';
import '../ui/List.css';
import './Settings.css';

const Device = ({ device, model }: { device: DeviceRow; model: TrustedDevicesModel }) => (
  <li class="row device">
    <span class="lead">
      <Icon name="phone" />
    </span>
    <span class="main">
      <b>
        {device.name}
        {device.isThisDevice && <span class="tag">{texts.thisDevice}</span>}
      </b>
      <small>{device.since}</small>
      <small>{device.lastUsed}</small>
    </span>
    <button
      type="button"
      class="btn small"
      aria-label={`${texts.remove} ${device.name}`}
      disabled={!model.canChange}
      onClick={() => model.remove(device.id)}
    >
      {texts.remove}
    </button>
  </li>
);

function TrustedDevices() {
  const model = useTrustedDevices();
  if (model.state === 'loading') return <div class="list settings-skeleton" />;
  if (model.state === 'failed')
    return (
      <div class="settings-failed">
        <p class="err">{texts.failed}</p>
        <button type="button" class="btn small" onClick={model.retry}>
          {texts.retry}
        </button>
      </div>
    );
  return (
    <>
      <ul class="list" aria-label={texts.trustedDevices}>
        {model.devices.map((device) => (
          <Device key={device.id} device={device} model={model} />
        ))}
        {model.devices.length === 0 && (
          <li class="row">
            <small>{texts.none}</small>
          </li>
        )}
      </ul>
      {model.canTrustHere && (
        <button
          type="button"
          class="btn block trust-here"
          disabled={!model.canChange}
          onClick={model.trustHere}
        >
          <Icon name="finger" />
          {texts.trustHere}
        </button>
      )}
    </>
  );
}

export const Settings = ({ shell }: { shell: ShellModel }) => (
  <main aria-label={texts.screen}>
    <header class="sub-header">
      <button type="button" class="icon-button" aria-label={appTexts.back} onClick={shell.back}>
        <Icon name="back" />
      </button>
      <h1>{texts.screen}</h1>
    </header>
    <h2 class="section">{texts.trustedDevices}</h2>
    <TrustedDevices />
  </main>
);
