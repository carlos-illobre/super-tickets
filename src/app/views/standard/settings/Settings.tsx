// Configuración (08 · pantalla 1; maqueta 3), de arriba abajo: la tolerancia, que se toca para
// cambiarla; lo que cuesta leer tickets en el mes, que abre su pantalla; la dirección de los tickets
// por mail con «Copiar»; el tema, con el mismo selector de día y noche que Inicio; los celulares
// con la huella, con «Quitar» en cada uno y «Usar la huella en este celular» si corresponde; y los
// servicios, la IA y la casilla de los mails (R7).
import { texts as appTexts, type ShellModel, useTheme } from '../../../modules/app/model.ts';
import {
  type CostsSummaryModel,
  type DeviceRow,
  type MailModel,
  type SettingsModel,
  type TrustedDevicesModel,
  texts,
  useSettings,
} from '../../../modules/settings/model.ts';
import { servicesTexts } from '../../../modules/settings/services/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { LoadFailed } from './LoadFailed.tsx';
import { Services } from './Services.tsx';
import { ToleranceSheet } from './ToleranceSheet.tsx';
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

const TrustedDevices = ({ model }: { model: TrustedDevicesModel }) => (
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

// El gasto del mes en curso, con el acceso a lo que cuesta leer tickets.
const CostsSummary = ({ model }: { model: CostsSummaryModel }) => (
  <div class="list">
    <button type="button" class="row" onClick={model.open}>
      <span class="main">
        <b>{model.month}</b>
        <small>{model.summary}</small>
      </span>
      <b class="num">{model.total}</b>
      <Icon name="chev" class="chev" />
    </button>
  </div>
);

const Tolerance = ({ model }: { model: SettingsModel }) => (
  <>
    <div class="list">
      <button
        type="button"
        class="row tolerance"
        aria-label={`${texts.tolerance}: ${model.tolerance.amount}`}
        disabled={!model.canChange}
        onClick={model.tolerance.edit}
      >
        <span class="main">
          <b class="num">{model.tolerance.amount}</b>
        </span>
        <Icon name="pen" class="pen" />
      </button>
    </div>
    <p class="settings-hint">{texts.toleranceHint}</p>
    {model.tolerance.sheet && <ToleranceSheet sheet={model.tolerance.sheet} />}
  </>
);

const Mail = ({ model }: { model: MailModel }) => (
  <>
    <div class="card mail-address">
      <p>{model.address}</p>
      <button type="button" class="btn small block" onClick={model.copy}>
        <Icon name="copy" />
        {texts.copy}
      </button>
    </div>
    <p class="settings-hint">{texts.mailHint}</p>
  </>
);

// El tema (R6.1): el mismo que el selector de Inicio, guardado en este dispositivo. Usa la etiqueta
// <selector-nocturno> que ya registró el arranque (ui/ThemeSwitch.tsx, en Inicio y en Entrar):
// importar el componente desde acá lo sacaría del arranque a un archivo aparte, que pesa más
// (ADR-005).
function Theme() {
  const { dark, chooseDark } = useTheme();
  return (
    <div class="list">
      <div class="row theme">
        <span class="main">
          <b>{texts.dark}</b>
          <small>{texts.themeHint}</small>
        </span>
        <selector-nocturno
          label={appTexts.darkTheme}
          noche={dark}
          onChange={(event) => chooseDark(event.detail.noche)}
        />
      </div>
    </div>
  );
}

function Content() {
  const model = useSettings();
  if (model.state === 'loading') return <div class="list settings-skeleton" />;
  if (model.state === 'failed') return <LoadFailed message={texts.failed} retry={model.retry} />;
  return (
    <>
      <h2 class="section">{texts.tolerance}</h2>
      <Tolerance model={model} />
      <h2 class="section">{texts.costs}</h2>
      <CostsSummary model={model.costs} />
      {model.mail && <h2 class="section">{texts.mail}</h2>}
      {model.mail && <Mail model={model.mail} />}
      <h2 class="section">{texts.theme}</h2>
      <Theme />
      <h2 class="section">{texts.trustedDevices}</h2>
      <TrustedDevices model={model.devices} />
      <h2 class="section">{servicesTexts.section}</h2>
      <Services model={model.services} />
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
    <Content />
  </main>
);
